import { IsBoolean, IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateIntermediaryLicenseDocumentDto {
  @IsString()
  @MaxLength(200)
  documentName: string;

  @IsString()
  @MaxLength(100)
  documentType: string;

  @IsString()
  @MaxLength(500)
  fileUrl: string;

  @IsOptional()
  @IsDateString()
  issueDate?: string;

  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;
}
