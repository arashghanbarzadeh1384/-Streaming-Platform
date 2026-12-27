import type { ConfigService } from '@nestjs/config';
import { TokenService } from './token.service.js';

function createConfig(overrides: Record<string, string> = {}): ConfigService {
  const values: Record<string, string> = {
    JWT_SECRET: 'a'.repeat(48),
    JWT_ISSUER: 'pardeh-api',
    JWT_AUDIENCE: 'pardeh-web',
    ACCESS_TOKEN_TTL: '15m',
    ...overrides,
  };
  return {
    getOrThrow: (key: string) => values[key],
    get: (key: string) => values[key],
  } as unknown as ConfigService;
}

describe('TokenService', () => {
  it('signs and verifies an access token', () => {
    const service = new TokenService(createConfig());
    const { token } = service.signAccessToken({
      userId: 'user-1',
      sessionId: 'session-1',
      roles: ['USER'],
      permissions: ['titles.read'],
    });

    const claims = service.verifyAccessToken(token);
    expect(claims).toMatchObject({
      sub: 'user-1',
      sid: 'session-1',
      roles: ['USER'],
      permissions: ['titles.read'],
    });
  });

  it('rejects tampered tokens', () => {
    const service = new TokenService(createConfig());
    const { token } = service.signAccessToken({
      userId: 'user-1',
      sessionId: 'session-1',
      roles: [],
      permissions: [],
    });
    const [header, payload, signature] = token.split('.');
    const tampered = `${header}.${payload}.${signature.slice(0, -2)}xx`;
    expect(service.verifyAccessToken(tampered)).toBeNull();
    expect(service.verifyAccessToken('not-a-token')).toBeNull();
  });

  it('rejects tokens signed with a different secret', () => {
    const issuer = new TokenService(createConfig());
    const verifier = new TokenService(createConfig({ JWT_SECRET: 'b'.repeat(48) }));
    const { token } = issuer.signAccessToken({
      userId: 'user-1',
      sessionId: 'session-1',
      roles: [],
      permissions: [],
    });
    expect(verifier.verifyAccessToken(token)).toBeNull();
  });
});
