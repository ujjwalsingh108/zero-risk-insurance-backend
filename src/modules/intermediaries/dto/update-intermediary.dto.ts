import {
	IsEmail,
	IsEnum,
	IsOptional,
	IsString,
	IsUUID,
	MaxLength,
} from 'class-validator';
import { IntermediaryStatus, IntermediaryType } from '@prisma/client';

export class UpdateIntermediaryDto {
	@IsOptional()
	@IsString()
	@MaxLength(30)
	code?: string;

	@IsOptional()
	@IsEnum(IntermediaryType)
	type?: IntermediaryType;

	@IsOptional()
	@IsEnum(IntermediaryStatus)
	status?: IntermediaryStatus;

	@IsOptional()
	@IsString()
	@MaxLength(200)
	legalName?: string;

	@IsOptional()
	@IsString()
	@MaxLength(200)
	displayName?: string;

	@IsOptional()
	@IsString()
	@MaxLength(100)
	fscNumber?: string;

	@IsOptional()
	@IsString()
	@MaxLength(100)
	registrationNumber?: string;

	@IsOptional()
	@IsString()
	@MaxLength(100)
	taxId?: string;

	@IsOptional()
	@IsEmail()
	contactEmail?: string;

	@IsOptional()
	@IsString()
	@MaxLength(50)
	contactPhone?: string;

	@IsOptional()
	@IsString()
	@MaxLength(100)
	region?: string;

	@IsOptional()
	@IsString()
	@MaxLength(255)
	addressLine1?: string;

	@IsOptional()
	@IsString()
	@MaxLength(255)
	addressLine2?: string;

	@IsOptional()
	@IsString()
	@MaxLength(100)
	city?: string;

	@IsOptional()
	@IsString()
	@MaxLength(100)
	country?: string;

	@IsOptional()
	@IsUUID()
	userId?: string;

	@IsOptional()
	metadata?: Record<string, unknown>;
}
