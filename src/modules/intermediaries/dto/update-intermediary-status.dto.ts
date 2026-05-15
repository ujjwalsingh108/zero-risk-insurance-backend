import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { IntermediaryStatus } from '@prisma/client';

export class UpdateIntermediaryStatusDto {
  @IsEnum(IntermediaryStatus)
  status: IntermediaryStatus;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  reason?: string;
}
