import { IsNumber, IsString, MaxLength, Min } from 'class-validator';

export class CreateRiskFactorDto {
  @IsString()
  @MaxLength(120)
  name: string;

  @IsNumber()
  @Min(0)
  weight: number;
}
