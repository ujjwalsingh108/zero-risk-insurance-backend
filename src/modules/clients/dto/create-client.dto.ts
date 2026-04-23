import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ClientType, KycStatus, RiskRating } from '@prisma/client';

export class CreateClientDto {
  @IsEnum(ClientType, {
    message: `clientType must be one of: ${Object.values(ClientType).join(', ')}`,
  })
  clientType: ClientType;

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

  @IsString()
  @IsOptional()
  @MinLength(1)
  @MaxLength(200)
  companyName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  nicNo?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  passportNo?: string;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  businessRegistrationNo?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  businessRegistrationCountry?: string;

  @IsBoolean()
  @IsOptional()
  businessRegistrationVerified?: boolean;

  @IsDateString()
  @IsOptional()
  businessRegistrationVerifiedAt?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  vatNo?: string;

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
  alternatePhone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  addressLine1?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  addressLine2?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  city?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  state?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  country?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  postalCode?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  occupation?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  businessType?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  industry?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  accountName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  subAccountName?: string;

  @IsBoolean()
  @IsOptional()
  isBlacklisted?: boolean;

  @IsEnum(RiskRating)
  @IsOptional()
  riskRating?: RiskRating;

  @IsEnum(KycStatus)
  @IsOptional()
  kycStatus?: KycStatus;

  @IsUUID()
  @IsOptional()
  createdBy?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
