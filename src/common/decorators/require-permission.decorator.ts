import { SetMetadata } from '@nestjs/common';
import { Action, Resource } from '@prisma/client';

export const PERMISSION_KEY = 'required_permission';

export interface PermissionMetadata {
  resource: Resource;
  action: Action;
}

export const RequirePermission = (resource: Resource | string, action: Action | string) =>
  SetMetadata(PERMISSION_KEY, { resource, action } as PermissionMetadata);
