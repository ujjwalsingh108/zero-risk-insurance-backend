import { PrismaClient } from '@prisma/client';
import { Action, Resource, UserRole } from '@prisma/client';
import countries = require('world-countries');

type WorldCountry = {
  name: {
    common: string;
  };
  cca2?: string;
  independent?: boolean | null;
  unMember?: boolean;
  idd?: {
    root?: string;
    suffixes?: string[];
  };
  status?: string;
};

const prisma = new PrismaClient();
const countriesData = countries as unknown as WorldCountry[];

function isSovereignCountry(country: WorldCountry): boolean {
  return country.status === 'officially-assigned'
    && country.independent === true
    && country.unMember === true
    && country.name.common !== 'Vatican City';
}

function normalizeCallingCode(country: WorldCountry): string | null {
  const root = country.idd?.root;
  const suffixes = country.idd?.suffixes ?? [];

  if (!root || suffixes.length === 0) {
    return null;
  }

  if (root === '+1' || root === '+7') {
    return root;
  }

  return `${root}${suffixes[0]}`;
}

function buildCountryCodeRows() {
  const rows = countriesData
    .filter((country) => {
      return isSovereignCountry(country)
        && Boolean(normalizeCallingCode(country));
    })
    .map((country) => {
      const value = normalizeCallingCode(country);

      return {
        label: `${country.name.common} (${value})`,
        value: value as string,
      };
    })
    .sort((left, right) => left.label.localeCompare(right.label));

  return rows.filter((row, index) => {
    return rows.findIndex((candidate) => candidate.label === row.label) === index;
  });
}

async function main(): Promise<void> {
  const rows = buildCountryCodeRows();

  await prisma.countryCode.deleteMany();

  if (rows.length > 0) {
    await prisma.countryCode.createMany({
      data: rows,
    });
  }

  console.log(`Seeded ${rows.length} country code rows`);

  await seedPermissions();
}

// ---------------------------------------------------------------------------
// ABAC seed
// ---------------------------------------------------------------------------

async function seedPermissions(): Promise<void> {
  const resources = Object.values(Resource);
  const actions = Object.values(Action);

  // Upsert every resource × action combination
  for (const resource of resources) {
    for (const action of actions) {
      await prisma.permission.upsert({
        where: { resource_action: { resource, action } },
        create: {
          resource,
          action,
          description: `${action} on ${resource}`,
        },
        update: {},
      });
    }
  }

  const allPerms = await prisma.permission.findMany();

  const permMap = new Map<string, string>(
    allPerms.map((p) => [`${p.resource}:${p.action}`, p.id]),
  );

  // Helper to look up a permissionId
  function pid(resource: Resource, action: Action): string {
    const id = permMap.get(`${resource}:${action}`);
    if (!id) throw new Error(`Permission not found: ${resource}:${action}`);
    return id;
  }

  // ── Default ADMIN permissions: MANAGE on everything ────────────────────
  const adminPerms: Array<{ resource: Resource; action: Action }> = resources.map(
    (r) => ({ resource: r, action: Action.MANAGE }),
  );

  for (const { resource, action } of adminPerms) {
    await prisma.rolePermission.upsert({
      where: {
        role_permissionId: {
          role: UserRole.ADMIN,
          permissionId: pid(resource, action),
        },
      },
      create: { role: UserRole.ADMIN, permissionId: pid(resource, action) },
      update: {},
    });
  }

  // ── Default AGENT permissions ──────────────────────────────────────────
  const agentPerms: Array<{ resource: Resource; action: Action }> = [
    { resource: Resource.INTERMEDIARIES, action: Action.READ },
    { resource: Resource.COMMISSIONS, action: Action.READ },
    { resource: Resource.REPORTS, action: Action.READ },
    { resource: Resource.PORTFOLIO_TRANSFERS, action: Action.READ },
    { resource: Resource.CLIENTS, action: Action.READ },
    { resource: Resource.CLIENTS, action: Action.CREATE },
    { resource: Resource.CLIENTS, action: Action.UPDATE },
    { resource: Resource.CLIENT_KYC, action: Action.READ },
    { resource: Resource.CLIENT_KYC, action: Action.CREATE },
    { resource: Resource.CLIENT_KYC, action: Action.UPDATE },
    { resource: Resource.CLIENT_DOCUMENTS, action: Action.READ },
    { resource: Resource.CLIENT_DOCUMENTS, action: Action.CREATE },
    { resource: Resource.CLIENT_DOCUMENTS, action: Action.UPDATE },
    { resource: Resource.CLIENT_WORKFLOW, action: Action.UPDATE },
    { resource: Resource.CLIENT_RISK, action: Action.READ },
    { resource: Resource.POLICIES, action: Action.READ },
    { resource: Resource.POLICIES, action: Action.CREATE },
    { resource: Resource.POLICIES, action: Action.UPDATE },
    { resource: Resource.RISK_FACTORS, action: Action.READ },
    { resource: Resource.DOCUMENT_TYPES, action: Action.READ },
    { resource: Resource.COUNTRY_CODES, action: Action.READ },
  ];

  for (const { resource, action } of agentPerms) {
    await prisma.rolePermission.upsert({
      where: {
        role_permissionId: {
          role: UserRole.AGENT,
          permissionId: pid(resource, action),
        },
      },
      create: { role: UserRole.AGENT, permissionId: pid(resource, action) },
      update: {},
    });
  }

  // ── Default CUSTOMER permissions ───────────────────────────────────────
  const customerPerms: Array<{ resource: Resource; action: Action }> = [
    { resource: Resource.POLICIES, action: Action.READ },
    { resource: Resource.COUNTRY_CODES, action: Action.READ },
    { resource: Resource.DOCUMENT_TYPES, action: Action.READ },
    { resource: Resource.REPORTS, action: Action.READ },
  ];

  for (const { resource, action } of customerPerms) {
    await prisma.rolePermission.upsert({
      where: {
        role_permissionId: {
          role: UserRole.CUSTOMER,
          permissionId: pid(resource, action),
        },
      },
      create: { role: UserRole.CUSTOMER, permissionId: pid(resource, action) },
      update: {},
    });
  }

  console.log(`Seeded ${allPerms.length} permissions with default role mappings`);
}

main()
  .catch(async (error) => {
    console.error('Failed to seed country codes', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });