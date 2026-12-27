import type { AuthUser } from '../../common/auth-user.js';
import { PermissionPolicy } from './permission.policy.js';

function user(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'u1',
    email: 'user@pardeh.example',
    name: 'User',
    roles: ['USER'],
    permissions: [],
    sessionId: 's1',
    ...overrides,
  };
}

describe('PermissionPolicy', () => {
  const policy = new PermissionPolicy();

  it('denies anonymous users', () => {
    expect(policy.can(null, 'titles.read')).toBe(false);
    expect(policy.canAny(null, ['titles.read'])).toBe(false);
  });

  it('allows users holding the permission', () => {
    expect(policy.can(user({ permissions: ['titles.read'] }), 'titles.read')).toBe(true);
    expect(policy.can(user({ permissions: ['titles.read'] }), 'titles.delete')).toBe(false);
  });

  it('allows SUPER_ADMIN for everything', () => {
    const admin = user({ roles: ['SUPER_ADMIN'], permissions: [] });
    expect(policy.can(admin, 'settings.manage')).toBe(true);
    expect(policy.canAny(admin, ['anything'])).toBe(true);
  });

  it('canAny matches any listed permission', () => {
    const editor = user({ permissions: ['reviews.moderate'] });
    expect(policy.canAny(editor, ['users.delete', 'reviews.moderate'])).toBe(true);
    expect(policy.canAny(editor, ['users.delete', 'settings.manage'])).toBe(false);
  });
});
