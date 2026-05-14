import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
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
  constructor(private readonly permissionsService: PermissionsService) {}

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
