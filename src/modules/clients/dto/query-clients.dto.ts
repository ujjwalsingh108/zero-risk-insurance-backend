import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { ClientType, KycStatus, RiskRating } from '@prisma/client';

export class QueryClientsDto {
  @IsEnum(ClientType)
  @IsOptional()
  clientType?: ClientType;

  @IsEnum(KycStatus)
  @IsOptional()
  kycStatus?: KycStatus;

  @IsEnum(RiskRating)
  @IsOptional()
  riskRating?: RiskRating;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
