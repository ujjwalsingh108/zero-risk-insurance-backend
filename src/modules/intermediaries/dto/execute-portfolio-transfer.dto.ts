import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { TransferScope } from '@prisma/client';

export class ExecutePortfolioTransferDto {
  @IsUUID()
  sourceIntermediaryId: string;

  @IsUUID()
  targetIntermediaryId: string;

  @IsEnum(TransferScope)
  transferScope: TransferScope;

  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  policyIds: string[];

  @IsOptional()
  clientReferences?: Record<string, string>;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
