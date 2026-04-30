import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { DocumentCategory } from '@prisma/client';

export class CreateDocumentTypeDto {
  @IsString()
  @MaxLength(120)
  name: string;

  @IsEnum(DocumentCategory)
  category: DocumentCategory;

  @IsBoolean()
  @IsOptional()
  isMandatory?: boolean;

  @IsBoolean()
  @IsOptional()
  requiresExpiry?: boolean;
}
