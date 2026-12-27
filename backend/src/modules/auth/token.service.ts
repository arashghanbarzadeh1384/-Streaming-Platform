import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomUUID } from 'node:crypto';
import { parseDurationMs, safeEqual } from '../../common/utils.js';

export interface AccessTokenClaims {
  sub: string;
  sid: string;
  roles: string[];
  permissions: string[];
  iss: string;
  aud: string;
  iat: number;
  exp: number;
  jti: string;
}

@Injectable()
export class TokenService {
  private readonly secret: string;
  private readonly issuer: string;
  private readonly audience: string;
  private readonly accessTtlMs: number;

  constructor(config: ConfigService) {
    this.secret = config.getOrThrow<string>('JWT_SECRET');
    this.issuer = config.getOrThrow<string>('JWT_ISSUER');
    this.audience = config.getOrThrow<string>('JWT_AUDIENCE');
    this.accessTtlMs = parseDurationMs(config.get<string>('ACCESS_TOKEN_TTL') ?? '15m');
  }

  signAccessToken(input: {
    userId: string;
    sessionId: string;
    roles: string[];
    permissions: string[];
  }): { token: string; expiresAt: Date } {
    const now = Math.floor(Date.now() / 1000);
    const claims: AccessTokenClaims = {
      sub: input.userId,
      sid: input.sessionId,
      roles: input.roles,
      permissions: input.permissions,
      iss: this.issuer,
      aud: this.audience,
      iat: now,
      exp: now + Math.floor(this.accessTtlMs / 1000),
      jti: randomUUID(),
    };
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
    const signature = createHmac('sha256', this.secret).update(`${header}.${payload}`).digest('base64url');
    return {
      token: `${header}.${payload}.${signature}`,
      expiresAt: new Date(claims.exp * 1000),
    };
  }

  verifyAccessToken(token: string): AccessTokenClaims | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const expected = createHmac('sha256', this.secret).update(`${header}.${payload}`).digest('base64url');
    if (!safeEqual(signature, expected)) return null;
    try {
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AccessTokenClaims;
      const now = Math.floor(Date.now() / 1000);
      if (decoded.iss !== this.issuer || decoded.aud !== this.audience || decoded.exp <= now) return null;
      return decoded;
    } catch {
      return null;
    }
  }

  getAccessTtlMs(): number {
    return this.accessTtlMs;
  }
}
