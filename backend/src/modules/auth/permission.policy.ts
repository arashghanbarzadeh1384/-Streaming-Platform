import { Injectable } from '@nestjs/common';
import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../../common/auth-user.js';

@Policy()
@Injectable()
export class PermissionPolicy {
  can(user: AuthUser | null, permission: string): boolean {
    if (!user) return false;
    if (user.roles.includes('SUPER_ADMIN')) return true;
    return user.permissions.includes(permission);
  }

  canAny(user: AuthUser | null, permissions: string[]): boolean {
    if (!user) return false;
    if (user.roles.includes('SUPER_ADMIN')) return true;
    return permissions.some((permission) => user.permissions.includes(permission));
  }
}
