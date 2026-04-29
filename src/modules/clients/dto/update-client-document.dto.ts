import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ClientDocumentStatus, DocumentCategory } from '@prisma/client';

export class UpdateClientDocumentDto {
  @IsString()
  @MaxLength(80)
  @IsOptional()
  documentType?: string;

  @IsEnum(DocumentCategory)
  @IsOptional()
  category?: DocumentCategory;

  @IsString()
  @MaxLength(255)
  @IsOptional()
  fileName?: string;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  fileUrl?: string;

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

  @IsEnum(ClientDocumentStatus)
  @IsOptional()
  status?: ClientDocumentStatus;

  @IsBoolean()
  @IsOptional()
  isVerified?: boolean;

  @IsString()
  @IsOptional()
  uploadedBy?: string;
}
