import {
  IsArray,
  IsEnum,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ClientType,
} from '@prisma/client';
import {
  ClientAddressDto,
  ClientContactDto,
  ClientCorporateDetailsDto,
  ClientIndividualDetailsDto,
  ClientRelationshipDto,
} from './create-client.dto';

export class UpdateClientDto {
  @IsEnum(ClientType)
  @IsOptional()
  clientType?: ClientType;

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
}
