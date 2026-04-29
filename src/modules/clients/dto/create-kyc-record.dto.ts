import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { KycRiskFlag, KycStatus } from '@prisma/client';

export class CreateKycRecordDto {
  @IsEnum(KycStatus)
  @IsOptional()
  status?: KycStatus;

  @IsEnum(KycRiskFlag)
  @IsOptional()
  riskFlag?: KycRiskFlag;

  @IsString()
  @IsOptional()
  verifiedBy?: string;

  @IsDateString()
  @IsOptional()
  verifiedAt?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  remarks?: string;
}
