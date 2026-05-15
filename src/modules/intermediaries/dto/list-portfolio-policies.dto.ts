import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PolicyStatus } from '@prisma/client';

export class ListPortfolioPoliciesDto {
  @IsOptional()
  @IsEnum(PolicyStatus)
  status?: PolicyStatus;

  @IsOptional()
  @IsString()
  search?: string;
}
