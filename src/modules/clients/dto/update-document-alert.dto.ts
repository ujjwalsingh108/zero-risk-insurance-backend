import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateDocumentAlertDto {
  @IsBoolean()
  @IsOptional()
  isResolved?: boolean;
}
