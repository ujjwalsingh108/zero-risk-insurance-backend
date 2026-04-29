import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { DocumentReviewStatus } from '@prisma/client';

export class CreateDocumentVerificationDto {
  @IsEnum(DocumentReviewStatus)
  @IsOptional()
  status?: DocumentReviewStatus;

  @IsString()
  @IsOptional()
  verifiedBy?: string;

  @IsDateString()
  @IsOptional()
  verifiedAt?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  remarks?: string;
}
