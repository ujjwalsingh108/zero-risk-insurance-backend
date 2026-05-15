import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { AbacGuard } from '../../common/guards/abac.guard';
import {
  GrantRolePermissionByActionDto,
  RevokeRolePermissionDto,
} from './dto/grant-role-permission.dto';
import { GrantUserPermissionDto, RevokeUserPermissionDto } from './dto/grant-user-permission.dto';
import { PermissionsService } from './permissions.service';

@Controller('permissions')
@UseGuards(JwtAuthGuard, AbacGuard)
export class PermissionsController {
  constructor(
    private readonly permissionsService: PermissionsService,
    private readonly configService: ConfigService,
  ) {}

  // ── Permission catalog ────────────────────────────────────────────────────

  // GET /api/v1/permissions
  @Get()
  @RequirePermission('PERMISSIONS', 'READ')
  listPermissions() {
    return this.permissionsService.listPermissions();
  }

  // ── Role permissions ──────────────────────────────────────────────────────

  // GET /api/v1/permissions/roles?role=AGENT
  @Get('roles')
  @RequirePermission('PERMISSIONS', 'READ')
  listRolePermissions(@Query('role') role?: UserRole) {
    return this.permissionsService.listRolePermissions(role);
  }

  // POST /api/v1/permissions/roles/grant
  @Post('roles/grant')
  @RequirePermission('PERMISSIONS', 'MANAGE')
  grantRolePermission(
    @Body() dto: GrantRolePermissionByActionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.permissionsService.grantRolePermission(dto, user.sub);
  }

  // DELETE /api/v1/permissions/roles/revoke
  @Delete('roles/revoke')
  @RequirePermission('PERMISSIONS', 'MANAGE')
  revokeRolePermission(@Body() dto: RevokeRolePermissionDto) {
    return this.permissionsService.revokeRolePermission(dto.role, dto.permissionId);
  }

  // ── User-level permission overrides ───────────────────────────────────────

  // GET /api/v1/permissions/users/:userId
  @Get('users/:userId')
  @RequirePermission('PERMISSIONS', 'READ')
  listUserPermissions(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.permissionsService.listUserPermissions(userId);
  }

  // GET /api/v1/permissions/users/:userId/effective
  @Get('users/:userId/effective')
  @RequirePermission('PERMISSIONS', 'READ')
  getEffectivePermissions(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.permissionsService.getEffectivePermissions(userId);
  }

  // GET /api/v1/permissions/me/effective
  // Intended for frontend route/feature gating for the authenticated user.
  @Get('me/effective')
  getMyEffectivePermissions(@CurrentUser() user: AuthenticatedUser) {
    return this.permissionsService.getCurrentUserEffectivePermissions(user.sub);
  }

  // POST /api/v1/permissions/bootstrap
  // Emergency/bootstrap endpoint to initialize strict RBAC mappings.
  // Requires: ADMIN JWT + x-rbac-bootstrap-key header value matching RBAC_BOOTSTRAP_KEY.
  @Post('bootstrap')
  bootstrapDefaultRolePermissions(
    @CurrentUser() user: AuthenticatedUser,
    @Headers('x-rbac-bootstrap-key') providedBootstrapKey?: string,
  ) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only ADMIN can bootstrap RBAC permissions');
    }

    const configuredBootstrapKey = this.configService.get<string>('RBAC_BOOTSTRAP_KEY');

    if (!configuredBootstrapKey) {
      throw new ForbiddenException('RBAC bootstrap is not configured on server');
    }

    if (!providedBootstrapKey || providedBootstrapKey !== configuredBootstrapKey) {
      throw new ForbiddenException('Invalid RBAC bootstrap key');
    }

    return this.permissionsService.bootstrapDefaultRolePermissions(user.sub);
  }

  // POST /api/v1/permissions/users/grant
  @Post('users/grant')
  @RequirePermission('PERMISSIONS', 'MANAGE')
  grantUserPermission(
    @Body() dto: GrantUserPermissionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.permissionsService.grantUserPermission(dto, user.sub);
  }

  // DELETE /api/v1/permissions/users/revoke
  @Delete('users/revoke')
  @RequirePermission('PERMISSIONS', 'MANAGE')
  revokeUserPermission(@Body() dto: RevokeUserPermissionDto) {
    return this.permissionsService.revokeUserPermission(
      dto.userId,
      dto.permissionId,
    );
  }
}
