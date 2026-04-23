import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ClientStatus,
  ClientType,
  KycStatus,
  RiskRating,
} from '@prisma/client';
import {
  ClientAddressDto,
  ClientAgentAssignmentDto,
  ClientContactDto,
  ClientCorporateDetailsDto,
  ClientDocumentInputDto,
  ClientIndividualDetailsDto,
  ClientRelationshipDto,
  ClientRiskFactorValueInputDto,
  KycRecordInputDto,
  RiskAssessmentInputDto,
} from './create-client.dto';

export class UpdateClientDto {
  @IsEnum(ClientType)
  @IsOptional()
  clientType?: ClientType;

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

  // Backward compatibility: accepted but unused
  @IsString()
  @IsOptional()
  @MaxLength(100)
  firstName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  lastName?: string;

  @IsEnum(RiskRating)
  @IsOptional()
  riskRating?: RiskRating;

  @IsEnum(KycStatus)
  @IsOptional()
  kycStatus?: KycStatus;

  @IsDateString()
  @IsOptional()
  businessRegistrationVerifiedAt?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
