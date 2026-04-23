import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import {
  ClientStatus,
  ClientType,
  RiskRating,
} from '@prisma/client';

export class QueryClientsDto {
  @IsEnum(ClientType)
  @IsOptional()
  clientType?: ClientType;

  @IsEnum(ClientStatus)
  @IsOptional()
  status?: ClientStatus;

  @IsEnum(RiskRating)
  @IsOptional()
  riskLevel?: RiskRating;

  @IsUUID()
  @IsOptional()
  assignedAgentId?: string;

  @IsUUID()
  @IsOptional()
  organizationId?: string;
}
