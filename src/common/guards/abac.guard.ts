import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Action, Resource } from '@prisma/client';
import { AuthenticatedUser } from '../../modules/auth/interfaces/authenticated-user.interface';
import { PermissionsService } from '../../modules/permissions/permissions.service';
import {
  PERMISSION_KEY,
  PermissionMetadata,
} from '../decorators/require-permission.decorator';

@Injectable()
export class AbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionsService: PermissionsService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<PermissionMetadata | undefined>(
      PERMISSION_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );

    // No permission annotation on this route → allow (relies on other guards)
    if (!required) return true;

    const request = ctx.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    const allowed = await this.permissionsService.hasPermission(
      user.sub,
      user.role,
      required.resource as Resource,
      required.action as Action,
    );

    if (!allowed) {
      throw new ForbiddenException(
        `You do not have permission to ${required.action} on ${required.resource}`,
      );
    }

    return true;
  }
}
