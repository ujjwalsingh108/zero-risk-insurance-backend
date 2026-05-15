import { IsEnum, IsOptional } from 'class-validator';
import { InsuranceBusinessClass } from '@prisma/client';

export class QueryCommissionHistoryDto {
  @IsOptional()
  @IsEnum(InsuranceBusinessClass)
  businessClass?: InsuranceBusinessClass;
}
