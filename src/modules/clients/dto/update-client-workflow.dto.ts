import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ClientStatus, RiskRating } from '@prisma/client';

export class WorkflowRiskFactorValueDto {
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

export class WorkflowRiskAssessmentDto {
  @IsNumber()
  score: number;

  @IsEnum(RiskRating)
  riskLevel: RiskRating;

  @IsDateString()
  assessedAt: string;

  @IsUUID()
  @IsOptional()
  assessedBy?: string;
}

export class WorkflowAgentAssignmentDto {
  @IsString()
  agentId: string;

  @IsDateString()
  assignedAt: string;

  @IsBoolean()
  isActive: boolean;
}

export class UpdateClientWorkflowDto {
  @IsEnum(ClientStatus)
  @IsOptional()
  status?: ClientStatus;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  source?: string;

  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @IsString()
  @IsOptional()
  assignedAgentId?: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  riskScore?: number;

  @IsEnum(RiskRating)
  @IsOptional()
  riskLevel?: RiskRating;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkflowRiskFactorValueDto)
  @IsOptional()
  riskFactorValues?: WorkflowRiskFactorValueDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkflowRiskAssessmentDto)
  @IsOptional()
  riskAssessments?: WorkflowRiskAssessmentDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkflowAgentAssignmentDto)
  @IsOptional()
  agentAssignments?: WorkflowAgentAssignmentDto[];
}
