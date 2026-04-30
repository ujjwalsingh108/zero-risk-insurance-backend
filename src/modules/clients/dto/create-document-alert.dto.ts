import { IsBoolean, IsDateString, IsEnum, IsOptional } from 'class-validator';
import { DocumentAlertType } from '@prisma/client';

export class CreateDocumentAlertDto {
  @IsEnum(DocumentAlertType)
  alertType: DocumentAlertType;

  @IsDateString()
  alertDate: string;

  @IsBoolean()
  @IsOptional()
  isResolved?: boolean;
}
