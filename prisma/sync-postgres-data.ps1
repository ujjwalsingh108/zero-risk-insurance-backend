<#
.SYNOPSIS
Safely sync selected local Postgres tables to the zero-risk-insurance droplet.

.DESCRIPTION
Exports data from the local Docker Postgres container, optionally expands the
table set through foreign-key relationships, creates a remote backup of the
affected tables, uploads the generated SQL, and imports it into the remote
Postgres container.

The import is idempotent for inserts because generated INSERT statements are
rewritten to use ON CONFLICT DO NOTHING. Existing rows are preserved. This
script does not delete or update remote rows.

.EXAMPLE
./prisma/sync-postgres-data.ps1 -Tables users,policies -IncludeRelated

.EXAMPLE
./prisma/sync-postgres-data.ps1 -Tables clients -IncludeRelated -RelationMode both

.EXAMPLE
./prisma/sync-postgres-data.ps1 -Tables policies -RelationMode parents -DryRun
#>

[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string[]]$Tables,

  [switch]$IncludeRelated,

  [ValidateSet('parents', 'children', 'both')]
  [string]$RelationMode = 'both',

  [switch]$DryRun,

  [switch]$SkipRemoteBackup,

  [string]$SshHost = 'root@143.244.129.143',

  [string]$SshKeyPath = '~/.ssh/id_ed25519_digitalocean',

  [string]$RemoteAppDir = '/root/zero-risk-insurance',

  [string]$DbContainer = 'zero_risk_db',

  [string]$DbUser = 'zerorisK_user',

  [string]$DbName = 'zero_risk_insurance'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Write-Info {
  param([string]$Message)

  Write-Host "[sync] $Message"
}

function Resolve-HomePath {
  param([string]$PathValue)

  if ($PathValue.StartsWith('~/') -or $PathValue.StartsWith('~\')) {
    return Join-Path ([Environment]::GetFolderPath('UserProfile')) $PathValue.Substring(2)
  }

  return $PathValue
}

function Assert-Command {
  param([string]$Name)

  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "Required command '$Name' is not available in PATH."
  }
}

function New-TempSqlFile {
  param([string]$Sql)

  $file = New-TemporaryFile
  Set-Content -Path $file.FullName -Value $Sql -Encoding UTF8
  return $file.FullName
}

function Invoke-LocalPsql {
  param([string]$Sql)

  $sqlPath = New-TempSqlFile -Sql $Sql

  try {
    $output = Get-Content -Path $sqlPath | & docker exec -i $DbContainer psql -U $DbUser -d $DbName -At -F '|' -f -

    if ($LASTEXITCODE -ne 0) {
      throw 'Local psql command failed.'
    }

    return @($output | Where-Object { $_ -ne $null -and $_.Trim() -ne '' })
  }
  finally {
    Remove-Item -Path $sqlPath -ErrorAction SilentlyContinue
  }
}

function Invoke-RemotePsql {
  param([string]$Sql)

  $sqlPath = New-TempSqlFile -Sql $Sql
  $remoteCommand = "docker exec -i $DbContainer psql -U $DbUser -d $DbName -At -F '|' -f -"

  try {
    $output = Get-Content -Path $sqlPath | & ssh -i $script:ResolvedSshKeyPath $SshHost $remoteCommand

    if ($LASTEXITCODE -ne 0) {
      throw 'Remote psql command failed.'
    }

    return @($output | Where-Object { $_ -ne $null -and $_.Trim() -ne '' })
  }
  finally {
    Remove-Item -Path $sqlPath -ErrorAction SilentlyContinue
  }
}

function Get-PublicTables {
  $rows = Invoke-LocalPsql -Sql @'
SELECT tablename
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
'@

  $tableSet = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
  foreach ($row in $rows) {
    [void]$tableSet.Add($row)
  }

  return $tableSet
}

function Get-ForeignKeyEdges {
  $rows = Invoke-LocalPsql -Sql @'
SELECT DISTINCT
  tc.table_name AS child_table,
  ccu.table_name AS parent_table
FROM information_schema.table_constraints tc
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
ORDER BY tc.table_name, ccu.table_name;
'@

  $edges = New-Object System.Collections.Generic.List[object]

  foreach ($row in $rows) {
    $parts = $row -split '\|', 2
    if ($parts.Count -eq 2) {
      $edges.Add([pscustomobject]@{
        Child = $parts[0]
        Parent = $parts[1]
      })
    }
  }

  return $edges
}

function Expand-TableSet {
  param(
    [string[]]$InitialTables,
    [System.Collections.Generic.List[object]]$Edges,
    [ValidateSet('parents', 'children', 'both')]
    [string]$Mode
  )

  $resolved = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
  $queue = [System.Collections.Generic.Queue[string]]::new()

  foreach ($table in $InitialTables) {
    $queue.Enqueue($table)
  }

  while ($queue.Count -gt 0) {
    $table = $queue.Dequeue()

    if (-not $resolved.Add($table)) {
      continue
    }

    foreach ($edge in $Edges) {
      if (($Mode -eq 'parents' -or $Mode -eq 'both') -and $edge.Child -eq $table) {
        $queue.Enqueue($edge.Parent)
      }

      if (($Mode -eq 'children' -or $Mode -eq 'both') -and $edge.Parent -eq $table) {
        $queue.Enqueue($edge.Child)
      }
    }
  }

  $tables = @($resolved)
  [Array]::Sort($tables, [System.StringComparer]::OrdinalIgnoreCase)
  return $tables
}

function Get-OrderedTables {
  param(
    [string[]]$SelectedTables,
    [System.Collections.Generic.List[object]]$Edges
  )

  $selectedSet = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
  foreach ($table in $SelectedTables) {
    [void]$selectedSet.Add($table)
  }

  $inDegree = @{}
  $adjacency = @{}

  foreach ($table in $SelectedTables) {
    $inDegree[$table] = 0
    $adjacency[$table] = New-Object System.Collections.Generic.List[string]
  }

  foreach ($edge in $Edges) {
    if ($selectedSet.Contains($edge.Parent) -and $selectedSet.Contains($edge.Child)) {
      $adjacency[$edge.Parent].Add($edge.Child)
      $inDegree[$edge.Child] += 1
    }
  }

  $ready = New-Object System.Collections.Generic.List[string]
  foreach ($table in $SelectedTables) {
    if ($inDegree[$table] -eq 0) {
      $ready.Add($table)
    }
  }
  $ready.Sort([System.StringComparer]::OrdinalIgnoreCase)

  $ordered = New-Object System.Collections.Generic.List[string]

  while ($ready.Count -gt 0) {
    $table = $ready[0]
    $ready.RemoveAt(0)
    $ordered.Add($table)

    foreach ($child in $adjacency[$table]) {
      $inDegree[$child] -= 1
      if ($inDegree[$child] -eq 0) {
        $ready.Add($child)
      }
    }

    $ready.Sort([System.StringComparer]::OrdinalIgnoreCase)
  }

  if ($ordered.Count -ne $SelectedTables.Count) {
    $remaining = $SelectedTables | Where-Object { $_ -notin $ordered }
    $remaining = @($remaining)
    [Array]::Sort($remaining, [System.StringComparer]::OrdinalIgnoreCase)
    foreach ($table in $remaining) {
      $ordered.Add($table)
    }
  }

  return @($ordered)
}

function Export-LocalDump {
  param(
    [string[]]$OrderedTables,
    [string]$DumpPath
  )

  $args = @(
    'exec',
    '-i',
    $DbContainer,
    'pg_dump',
    '-U',
    $DbUser,
    '-d',
    $DbName,
    '--data-only',
    '--column-inserts',
    '--inserts'
  )

  foreach ($table in $OrderedTables) {
    $args += "--table=public.$table"
  }

  $dumpOutput = & docker @args
  if ($LASTEXITCODE -ne 0) {
    throw 'Local pg_dump failed.'
  }

  Set-Content -Path $DumpPath -Value $dumpOutput -Encoding UTF8
}

function Convert-DumpToIdempotentImport {
  param(
    [string]$DumpPath,
    [string]$ImportPath
  )

  $rawDump = Get-Content -Path $DumpPath -Raw
  $rewrittenDump = [System.Text.RegularExpressions.Regex]::Replace(
    $rawDump,
    '(?ms)^(INSERT INTO public\.[\s\S]+?);$',
    '$1 ON CONFLICT DO NOTHING;'
  )

  $scriptContent = @(
    'BEGIN;',
    $rewrittenDump.Trim(),
    'COMMIT;'
  ) -join [Environment]::NewLine

  Set-Content -Path $ImportPath -Value $scriptContent -Encoding UTF8
}

function New-RemoteBackup {
  param([string[]]$OrderedTables)

  $timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
  $backupName = "sync_backup_${timestamp}_$($OrderedTables.Count)_tables.sql"
  $remoteBackupPath = "$RemoteAppDir/$backupName"
  $tableArgs = ($OrderedTables | ForEach-Object { "--table=public.$_" }) -join ' '
  $remoteCommand = "cd $RemoteAppDir && docker exec $DbContainer pg_dump -U $DbUser -d $DbName --data-only --column-inserts --inserts $tableArgs > '$remoteBackupPath' && printf '%s`n' '$remoteBackupPath'"

  $output = & ssh -i $ResolvedSshKeyPath $SshHost $remoteCommand
  if ($LASTEXITCODE -ne 0) {
    throw 'Remote backup creation failed.'
  }

  return ($output | Select-Object -Last 1)
}

function Upload-ImportScript {
  param(
    [string]$LocalImportPath,
    [string]$RemoteImportPath
  )

  & scp -i $ResolvedSshKeyPath $LocalImportPath "${SshHost}:$RemoteImportPath"
  if ($LASTEXITCODE -ne 0) {
    throw 'Failed to upload import script to the droplet.'
  }
}

function Invoke-RemoteImport {
  param([string]$RemoteImportPath)

  $remoteCommand = "docker exec -i $DbContainer psql -U $DbUser -d $DbName -v ON_ERROR_STOP=1 -f - < '$RemoteImportPath'"
  & ssh -i $ResolvedSshKeyPath $SshHost $remoteCommand
  if ($LASTEXITCODE -ne 0) {
    throw 'Remote import failed.'
  }
}

function Get-RemoteCounts {
  param([string[]]$OrderedTables)

  $queries = foreach ($table in $OrderedTables) {
    "SELECT '{0}|' || count(*) FROM public.""{0}"";" -f $table
  }

  return Invoke-RemotePsql -Sql ($queries -join [Environment]::NewLine)
}

Assert-Command -Name 'docker'
Assert-Command -Name 'ssh'
Assert-Command -Name 'scp'

$ResolvedSshKeyPath = Resolve-HomePath -PathValue $SshKeyPath
if (-not (Test-Path -Path $ResolvedSshKeyPath)) {
  throw "SSH key not found at '$ResolvedSshKeyPath'."
}

$availableTables = Get-PublicTables
$normalizedTables = foreach ($table in $Tables) { $table.Trim() }

foreach ($table in $normalizedTables) {
  if (-not $availableTables.Contains($table)) {
    throw "Table '$table' does not exist in the local public schema."
  }
}

$foreignKeyEdges = Get-ForeignKeyEdges

$selectedTables = if ($IncludeRelated) {
  Expand-TableSet -InitialTables $normalizedTables -Edges $foreignKeyEdges -Mode $RelationMode
} else {
  @($normalizedTables | Sort-Object -Unique)
}

$orderedTables = Get-OrderedTables -SelectedTables $selectedTables -Edges $foreignKeyEdges

Write-Info ("Selected tables: {0}" -f ($orderedTables -join ', '))

$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$localDumpPath = Join-Path $env:TEMP "zero_risk_sync_${timestamp}.sql"
$localImportPath = Join-Path $env:TEMP "zero_risk_sync_import_${timestamp}.sql"
$remoteImportPath = "$RemoteAppDir/sync_import_${timestamp}.sql"

Export-LocalDump -OrderedTables $orderedTables -DumpPath $localDumpPath
Convert-DumpToIdempotentImport -DumpPath $localDumpPath -ImportPath $localImportPath

Write-Info "Prepared local dump at $localDumpPath"
Write-Info "Prepared import script at $localImportPath"

if ($DryRun) {
  Write-Info 'Dry run enabled. No files were uploaded and no remote changes were made.'
  Write-Info ("Planned remote import path: {0}" -f $remoteImportPath)
  exit 0
}

if (-not $SkipRemoteBackup) {
  $backupPath = New-RemoteBackup -OrderedTables $orderedTables
  Write-Info "Created remote backup at $backupPath"
} else {
  Write-Info 'Skipping remote backup as requested.'
}

Upload-ImportScript -LocalImportPath $localImportPath -RemoteImportPath $remoteImportPath
Write-Info "Uploaded import script to $remoteImportPath"

Invoke-RemoteImport -RemoteImportPath $remoteImportPath
Write-Info 'Remote import completed successfully.'

$remoteCounts = Get-RemoteCounts -OrderedTables $orderedTables
foreach ($line in $remoteCounts) {
  Write-Info ("Remote count {0}" -f $line)
}

Write-Info 'Sync completed.'