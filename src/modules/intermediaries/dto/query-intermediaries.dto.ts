import { IsEnum, IsOptional, IsString } from 'class-validator';
import { IntermediaryStatus, IntermediaryType } from '@prisma/client';

export class QueryIntermediariesDto {
  @IsOptional()
  @IsEnum(IntermediaryType)
  type?: IntermediaryType;

  @IsOptional()
  @IsEnum(IntermediaryStatus)
  status?: IntermediaryStatus;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  region?: string;
}
