import { IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class UpdateRiskFactorDto {
  @IsString()
  @MaxLength(120)
  @IsOptional()
  name?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  weight?: number;
}
