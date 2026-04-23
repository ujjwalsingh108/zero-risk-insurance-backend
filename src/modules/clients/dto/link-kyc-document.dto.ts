import { IsUUID } from 'class-validator';

export class LinkKycDocumentDto {
  @IsUUID()
  documentId: string;
}