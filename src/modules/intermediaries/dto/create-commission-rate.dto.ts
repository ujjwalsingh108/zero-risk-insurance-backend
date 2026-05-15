import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { InsuranceBusinessClass } from '@prisma/client';

export class CreateIntermediaryCommissionRateDto {
  @IsEnum(InsuranceBusinessClass)
  businessClass: InsuranceBusinessClass;

  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(100)
  commissionPercent: number;

  @IsDateString()
  effectiveDate: string;

  @IsOptional()
  @IsString()
  deactivatedReason?: string;
}
