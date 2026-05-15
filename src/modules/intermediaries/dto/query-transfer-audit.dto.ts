import { IsOptional, IsUUID } from 'class-validator';

export class QueryTransferAuditDto {
  @IsOptional()
  @IsUUID()
  sourceIntermediaryId?: string;

  @IsOptional()
  @IsUUID()
  targetIntermediaryId?: string;
}
