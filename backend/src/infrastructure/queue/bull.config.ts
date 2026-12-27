import type { ConfigService } from '@nestjs/config';
import type { ConnectionOptions } from 'bullmq';

export function redisConnection(config: ConfigService): ConnectionOptions {
  const url = new URL(config.getOrThrow<string>('REDIS_URL'));
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    ...(url.username ? { username: decodeURIComponent(url.username) } : {}),
    ...(url.password ? { password: decodeURIComponent(url.password) } : {}),
    ...(url.pathname.length > 1 ? { db: Number(url.pathname.slice(1)) || 0 } : {}),
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };
}
