import { IsEnum, IsString, IsUUID } from 'class-validator';
import { Action, Resource, UserRole } from '@prisma/client';

export class GrantRolePermissionDto {
  @IsEnum(UserRole)
  role: UserRole;

  @IsUUID()
  permissionId: string;
}

export class GrantRolePermissionByActionDto {
  @IsEnum(UserRole)
  role: UserRole;

  @IsEnum(Resource)
  resource: Resource;

  @IsEnum(Action)
  action: Action;
}

export class RevokeRolePermissionDto {
  @IsEnum(UserRole)
  role: UserRole;

  @IsUUID()
  permissionId: string;
}
