import { IsBoolean, IsEnum, IsISO8601, IsOptional, IsUUID } from 'class-validator';
import { Action, Resource } from '@prisma/client';

export class GrantUserPermissionDto {
  @IsUUID()
  userId: string;

  @IsEnum(Resource)
  resource: Resource;

  @IsEnum(Action)
  action: Action;

  @IsOptional()
  @IsBoolean()
  granted?: boolean;

  @IsOptional()
  @IsISO8601()
  expiresAt?: string;
}

export class RevokeUserPermissionDto {
  @IsUUID()
  userId: string;

  @IsUUID()
  permissionId: string;
}
