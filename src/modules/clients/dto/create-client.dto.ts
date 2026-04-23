import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  AddressType,
  ClientDocumentStatus,
  ClientStatus,
  ClientType,
  DocumentAlertType,
  DocumentCategory,
  DocumentReviewStatus,
  Gender,
  KycRiskFlag,
  KycStatus,
  MaritalStatus,
  RelationshipType,
  RiskRating,
} from '@prisma/client';

export class ClientIndividualDetailsDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  firstName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  middleName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  lastName?: string;

  @IsDateString()
  @IsOptional()
  dob?: string;

  @IsEnum(Gender)
  @IsOptional()
  gender?: Gender;

  @IsEnum(MaritalStatus)
  @IsOptional()
  maritalStatus?: MaritalStatus;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  nationality?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  occupation?: string;

  @IsString()
  @IsOptional()
  @MaxLength(160)
  employerName?: string;

  @IsNumber()
  @IsOptional()
  annualIncome?: number;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  nicNumber?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  passportNumber?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  licenseNumber?: string;

  @IsDateString()
  @IsOptional()
  licenseExpiry?: string;
}

export class ClientCorporateDetailsDto {
  @IsString()
  @IsOptional()
  @MaxLength(200)
  corporateName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  tradeName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  brn?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  vatNumber?: string;

  @IsDateString()
  @IsOptional()
  incorporationDate?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  legalStructure?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  industry?: string;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  productsServices?: string;
}

export class ClientAddressDto {
  @IsEnum(AddressType)
  addressType: AddressType;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  line1?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  line2?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  line3?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  city?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  postalCode?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  country?: string;
}

export class ClientContactDto {
  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  whatsapp?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  alternatePhone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  website?: string;

  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;
}

export class ClientRelationshipDto {
  @IsEnum(RelationshipType)
  type: RelationshipType;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  relationship?: string;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  address?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  phone?: string;

  @IsEmail()
  @IsOptional()
  email?: string;
}

export class ClientAgentAssignmentDto {
  @IsString()
  agentId: string;

  @IsDateString()
  @IsOptional()
  assignedAt?: string;

  @IsDateString()
  @IsOptional()
  unassignedAt?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class KycDocumentInputDto {
  @IsString()
  @MaxLength(80)
  documentType: string;

  @IsString()
  @MaxLength(500)
  documentUrl: string;

  @IsEnum(DocumentReviewStatus)
  @IsOptional()
  status?: DocumentReviewStatus;

  @IsDateString()
  @IsOptional()
  uploadedAt?: string;
}

export class KycRecordInputDto {
  @IsEnum(KycStatus)
  @IsOptional()
  status?: KycStatus;

  @IsEnum(KycRiskFlag)
  @IsOptional()
  riskFlag?: KycRiskFlag;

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

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => KycDocumentInputDto)
  @IsOptional()
  documents?: KycDocumentInputDto[];
}

export class RiskAssessmentInputDto {
  @IsNumber()
  @IsOptional()
  score?: number;

  @IsEnum(RiskRating)
  riskLevel: RiskRating;

  @IsDateString()
  @IsOptional()
  assessedAt?: string;

  @IsString()
  @IsOptional()
  assessedBy?: string;
}

export class ClientRiskFactorValueInputDto {
  @IsUUID()
  riskFactorId: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  value?: string;

  @IsNumber()
  @IsOptional()
  score?: number;
}

export class DocumentVerificationInputDto {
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

export class DocumentAlertInputDto {
  @IsEnum(DocumentAlertType)
  alertType: DocumentAlertType;

  @IsDateString()
  alertDate: string;

  @IsBoolean()
  @IsOptional()
  isResolved?: boolean;
}

export class ClientDocumentInputDto {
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

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DocumentVerificationInputDto)
  @IsOptional()
  verifications?: DocumentVerificationInputDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DocumentAlertInputDto)
  @IsOptional()
  alerts?: DocumentAlertInputDto[];
}

export class CreateClientDto {
  @IsEnum(ClientType, {
    message: `clientType must be one of: ${Object.values(ClientType).join(', ')}`,
  })
  clientType: ClientType;

  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  source?: string;

  @IsEnum(ClientStatus)
  @IsOptional()
  status?: ClientStatus;

  @IsEnum(RiskRating)
  @IsOptional()
  riskLevel?: RiskRating;

  @IsNumber()
  @IsOptional()
  riskScore?: number;

  @IsString()
  @IsOptional()
  assignedAgentId?: string;

  @ValidateNested()
  @Type(() => ClientIndividualDetailsDto)
  @IsOptional()
  individualDetails?: ClientIndividualDetailsDto;

  @ValidateNested()
  @Type(() => ClientCorporateDetailsDto)
  @IsOptional()
  corporateDetails?: ClientCorporateDetailsDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClientAddressDto)
  @IsOptional()
  addresses?: ClientAddressDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClientContactDto)
  @IsOptional()
  contacts?: ClientContactDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClientRelationshipDto)
  @IsOptional()
  relationships?: ClientRelationshipDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClientAgentAssignmentDto)
  @IsOptional()
  agentAssignments?: ClientAgentAssignmentDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => KycRecordInputDto)
  @IsOptional()
  kycRecords?: KycRecordInputDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RiskAssessmentInputDto)
  @IsOptional()
  riskAssessments?: RiskAssessmentInputDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClientRiskFactorValueInputDto)
  @IsOptional()
  riskFactorValues?: ClientRiskFactorValueInputDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClientDocumentInputDto)
  @IsOptional()
  documents?: ClientDocumentInputDto[];

  // Backward compatibility: keep these accepted but unused in normalized model.
  @IsString()
  @IsOptional()
  @MinLength(1)
  @MaxLength(100)
  firstName?: string;

  @IsString()
  @IsOptional()
  @MinLength(1)
  @MaxLength(100)
  lastName?: string;

  @IsEnum(RiskRating)
  @IsOptional()
  riskRating?: RiskRating;

  @IsEnum(KycStatus)
  @IsOptional()
  kycStatus?: KycStatus;
}
