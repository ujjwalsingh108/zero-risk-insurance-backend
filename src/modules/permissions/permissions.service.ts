import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Action, Resource, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { GrantRolePermissionByActionDto } from './dto/grant-role-permission.dto';
import { GrantUserPermissionDto } from './dto/grant-user-permission.dto';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly defaultRolePermissionMatrix: Record<
    UserRole,
    Array<{ resource: Resource; action: Action }>
  > = {
    [UserRole.ADMIN]: Object.values(Resource).map((resource) => ({
      resource,
      action: Action.MANAGE,
    })),
    [UserRole.AGENT]: [
      { resource: Resource.INTERMEDIARIES, action: Action.READ },
      { resource: Resource.COMMISSIONS, action: Action.READ },
      { resource: Resource.REPORTS, action: Action.READ },
      { resource: Resource.PORTFOLIO_TRANSFERS, action: Action.READ },
      { resource: Resource.CLIENTS, action: Action.READ },
      { resource: Resource.CLIENTS, action: Action.CREATE },
      { resource: Resource.CLIENTS, action: Action.UPDATE },
      { resource: Resource.CLIENT_KYC, action: Action.READ },
      { resource: Resource.CLIENT_KYC, action: Action.CREATE },
      { resource: Resource.CLIENT_KYC, action: Action.UPDATE },
      { resource: Resource.CLIENT_DOCUMENTS, action: Action.READ },
      { resource: Resource.CLIENT_DOCUMENTS, action: Action.CREATE },
      { resource: Resource.CLIENT_DOCUMENTS, action: Action.UPDATE },
      { resource: Resource.CLIENT_WORKFLOW, action: Action.UPDATE },
      { resource: Resource.CLIENT_RISK, action: Action.READ },
      { resource: Resource.POLICIES, action: Action.READ },
      { resource: Resource.POLICIES, action: Action.CREATE },
      { resource: Resource.POLICIES, action: Action.UPDATE },
      { resource: Resource.RISK_FACTORS, action: Action.READ },
      { resource: Resource.DOCUMENT_TYPES, action: Action.READ },
      { resource: Resource.COUNTRY_CODES, action: Action.READ },
    ],
    [UserRole.CUSTOMER]: [
      { resource: Resource.POLICIES, action: Action.READ },
      { resource: Resource.COUNTRY_CODES, action: Action.READ },
      { resource: Resource.DOCUMENT_TYPES, action: Action.READ },
      { resource: Resource.REPORTS, action: Action.READ },
    ],
  };

  // ── Permission registry ───────────────────────────────────────────────────

  listPermissions() {
    return this.prisma.permission.findMany({
      orderBy: [{ resource: 'asc' }, { action: 'asc' }],
    });
  }

  // ── Role Permissions ──────────────────────────────────────────────────────

  listRolePermissions(role?: UserRole) {
    return this.prisma.rolePermission.findMany({
      where: role ? { role } : undefined,
      include: {
        permission: true,
        grantedBy: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
      orderBy: [{ role: 'asc' }],
    });
  }

  async grantRolePermission(
    dto: GrantRolePermissionByActionDto,
    grantedById: string,
  ) {
    const perm = await this.prisma.permission.findUnique({
      where: { resource_action: { resource: dto.resource, action: dto.action } },
    });

    if (!perm) {
      throw new NotFoundException(
        `Permission ${dto.resource}:${dto.action} does not exist`,
      );
    }

    return this.prisma.rolePermission.upsert({
      where: { role_permissionId: { role: dto.role, permissionId: perm.id } },
      create: { role: dto.role, permissionId: perm.id, grantedById },
      update: { grantedById },
      include: { permission: true },
    });
  }

  async revokeRolePermission(role: UserRole, permissionId: string) {
    const existing = await this.prisma.rolePermission.findUnique({
      where: { role_permissionId: { role, permissionId } },
    });

    if (!existing) {
      throw new NotFoundException('Role permission not found');
    }

    await this.prisma.rolePermission.delete({
      where: { role_permissionId: { role, permissionId } },
    });

    return { message: 'Role permission revoked successfully' };
  }

  // ── User Permissions (overrides) ──────────────────────────────────────────

  listUserPermissions(userId: string) {
    return this.prisma.userPermission.findMany({
      where: { userId },
      include: {
        permission: true,
        grantedBy: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });
  }

  async grantUserPermission(dto: GrantUserPermissionDto, grantedById: string) {
    // Ensure target user exists
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new NotFoundException('User not found');

    const perm = await this.prisma.permission.findUnique({
      where: { resource_action: { resource: dto.resource, action: dto.action } },
    });

    if (!perm) {
      throw new NotFoundException(
        `Permission ${dto.resource}:${dto.action} does not exist`,
      );
    }

    const granted = dto.granted !== false; // default true
    const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;

    return this.prisma.userPermission.upsert({
      where: { userId_permissionId: { userId: dto.userId, permissionId: perm.id } },
      create: {
        userId: dto.userId,
        permissionId: perm.id,
        granted,
        grantedById,
        ...(expiresAt && { expiresAt }),
      },
      update: {
        granted,
        grantedById,
        expiresAt: expiresAt ?? null,
      },
      include: { permission: true },
    });
  }

  async revokeUserPermission(userId: string, permissionId: string) {
    const existing = await this.prisma.userPermission.findUnique({
      where: { userId_permissionId: { userId, permissionId } },
    });

    if (!existing) throw new NotFoundException('User permission override not found');

    await this.prisma.userPermission.delete({
      where: { userId_permissionId: { userId, permissionId } },
    });

    return { message: 'User permission override removed successfully' };
  }

  // ── Effective permission check (used by guard) ────────────────────────────

  async hasPermission(
    userId: string,
    userRole: UserRole,
    resource: Resource,
    action: Action,
  ): Promise<boolean> {
    const perm = await this.prisma.permission.findUnique({
      where: { resource_action: { resource, action } },
    });

    if (!perm) return false;

    // 1. Check user-level explicit override first
    const userOverride = await this.prisma.userPermission.findUnique({
      where: { userId_permissionId: { userId, permissionId: perm.id } },
    });

    if (userOverride) {
      // If expired, treat as no override
      if (userOverride.expiresAt && userOverride.expiresAt < new Date()) {
        // fall through to role check
      } else {
        return userOverride.granted;
      }
    }

    // 2. Also check MANAGE action for the resource at user level
    const managePerm = await this.prisma.permission.findUnique({
      where: { resource_action: { resource, action: Action.MANAGE } },
    });

    if (managePerm) {
      const userManageOverride = await this.prisma.userPermission.findUnique({
        where: { userId_permissionId: { userId, permissionId: managePerm.id } },
      });
      if (
        userManageOverride &&
        userManageOverride.granted &&
        (!userManageOverride.expiresAt || userManageOverride.expiresAt >= new Date())
      ) {
        return true;
      }
    }

    // 3. Check role-level permissions
    const roleHas = await this.prisma.rolePermission.findFirst({
      where: {
        role: userRole,
        permission: { resource, action },
      },
    });

    if (roleHas) return true;

    // 4. Check MANAGE permission at role level
    const roleManage = await this.prisma.rolePermission.findFirst({
      where: {
        role: userRole,
        permission: { resource, action: Action.MANAGE },
      },
    });

    return !!roleManage;
  }

  // ── Admin can see effective permissions for any user ──────────────────────

  async getEffectivePermissions(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, firstName: true, lastName: true, role: true },
    });

    if (!user) throw new NotFoundException('User not found');

    const [rolePerms, userPerms] = await Promise.all([
      this.prisma.rolePermission.findMany({
        where: { role: user.role },
        include: { permission: true },
      }),
      this.prisma.userPermission.findMany({
        where: { userId },
        include: { permission: true },
      }),
    ]);

    // Build effective map: resource:action -> { granted, source }
    const effectiveMap = new Map<
      string,
      { resource: Resource; action: Action; granted: boolean; source: string }
    >();

    for (const rp of rolePerms) {
      const key = `${rp.permission.resource}:${rp.permission.action}`;
      effectiveMap.set(key, {
        resource: rp.permission.resource,
        action: rp.permission.action,
        granted: true,
        source: 'role',
      });
    }

    // User overrides win, but respect expiry
    for (const up of userPerms) {
      const key = `${up.permission.resource}:${up.permission.action}`;
      const expired = up.expiresAt && up.expiresAt < new Date();
      if (!expired) {
        effectiveMap.set(key, {
          resource: up.permission.resource,
          action: up.permission.action,
          granted: up.granted,
          source: 'user-override',
        });
      }
    }

    return {
      user,
      effectivePermissions: Array.from(effectiveMap.values()).sort((a, b) =>
        `${a.resource}:${a.action}`.localeCompare(`${b.resource}:${b.action}`),
      ),
    };
  }

  async getCurrentUserEffectivePermissions(userId: string) {
    return this.getEffectivePermissions(userId);
  }

  async bootstrapDefaultRolePermissions(grantedById: string) {
    const resources = Object.values(Resource);
    const actions = Object.values(Action);

    for (const resource of resources) {
      for (const action of actions) {
        await this.prisma.permission.upsert({
          where: { resource_action: { resource, action } },
          create: {
            resource,
            action,
            description: `${action} on ${resource}`,
          },
          update: {},
        });
      }
    }

    let grantedCount = 0;

    for (const [role, grants] of Object.entries(this.defaultRolePermissionMatrix) as Array<
      [UserRole, Array<{ resource: Resource; action: Action }>]
    >) {
      for (const grant of grants) {
        const permission = await this.prisma.permission.findUnique({
          where: {
            resource_action: {
              resource: grant.resource,
              action: grant.action,
            },
          },
          select: { id: true },
        });

        if (!permission) {
          throw new NotFoundException(
            `Permission ${grant.resource}:${grant.action} does not exist`,
          );
        }

        await this.prisma.rolePermission.upsert({
          where: {
            role_permissionId: {
              role,
              permissionId: permission.id,
            },
          },
          create: {
            role,
            permissionId: permission.id,
            grantedById,
          },
          update: {
            grantedById,
          },
        });

        grantedCount += 1;
      }
    }

    return {
      message: 'Default RBAC permissions bootstrapped successfully',
      grantedCount,
      roles: Object.keys(this.defaultRolePermissionMatrix),
    };
  }
}
