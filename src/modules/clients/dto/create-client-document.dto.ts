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

export class CreateClientDocumentDto {
  @IsString()
  @MaxLength(80)
  documentType: string;

  @IsEnum(DocumentCategory)
  category: DocumentCategory;

  @IsString()
  @MaxLength(255)
  fileName: string;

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
