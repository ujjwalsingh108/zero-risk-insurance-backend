import {
  IsString,
  IsEnum,
  IsNumber,
  IsDateString,
  IsOptional,
  IsPositive,
  IsUUID,
  MinLength,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PolicyType } from '@prisma/client';

export class CreatePolicyDto {
  @IsString()
  @MinLength(6)
  @MaxLength(30)
  policyNumber: string;

  @IsEnum(PolicyType, {
    message: `type must be one of: ${Object.values(PolicyType).join(', ')}`,
  })
  type: PolicyType;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Type(() => Number)
  premiumAmount: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Type(() => Number)
  coverageAmount: number;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @IsUUID()
  holderId: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}
