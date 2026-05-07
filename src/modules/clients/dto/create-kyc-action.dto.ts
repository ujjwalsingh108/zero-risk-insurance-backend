import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { DocumentCategory, KycRiskFlag, KycStatus } from '@prisma/client';

export enum KycActionDocumentStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export class KycActionDocumentVerificationDto {
  @IsEnum(KycActionDocumentStatus)
  status: KycActionDocumentStatus;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  remarks?: string;
}

export class KycActionDocumentDto {
  @IsString()
  @MaxLength(80)
  documentType: string;

  @IsEnum(DocumentCategory)
  @IsIn([DocumentCategory.KYC])
  category: DocumentCategory;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  fileName?: string;

  @IsString()
  @MaxLength(500)
  fileUrl: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  mimeType?: string;

  @IsNumber()
  @IsOptional()
  fileSize?: number;

  @IsDateString()
  @IsOptional()
  issueDate?: string;

  @IsDateString()
  @IsOptional()
  expiryDate?: string;

  @IsUUID()
  @IsOptional()
  uploadedBy?: string;

  @IsEnum(KycActionDocumentStatus)
  @IsOptional()
  status?: KycActionDocumentStatus;

  @IsBoolean()
  @IsOptional()
  isVerified?: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => KycActionDocumentVerificationDto)
  @IsOptional()
  verifications?: KycActionDocumentVerificationDto[];
}

export class CreateKycActionDto {
  @IsEnum(KycStatus)
  status: KycStatus;

  @IsEnum(KycRiskFlag)
  @IsOptional()
  riskFlag?: KycRiskFlag;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  remarks?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => KycActionDocumentDto)
  @IsOptional()
  documents?: KycActionDocumentDto[];
}
