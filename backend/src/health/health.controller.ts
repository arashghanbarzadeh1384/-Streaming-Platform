import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Can } from '@nestjs/authorization';
import { Storage } from '@nestjs/storage';
import {
  HealthCheck,
  HealthCheckService,
  HealthIndicatorService,
} from '@nestjs/terminus';
import { Redis } from 'ioredis';
import { Public } from '../common/decorators.js';
import { PrismaService } from '../database/prisma.service.js';

@Controller('health')
@Can.Anyone()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly indicator: HealthIndicatorService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly storage: Storage,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () =>
        this.indicator
          .check('database')
          .attempt(() => this.prisma.$queryRaw`SELECT 1`)
          .withTimeout(2500),
      () =>
        this.indicator
          .check('redis')
          .attempt(async () => {
            const redis = new Redis(this.config.getOrThrow<string>('REDIS_URL'), {
              lazyConnect: true,
              maxRetriesPerRequest: 1,
              connectTimeout: 1500,
            });
            try {
              await redis.connect();
              await redis.ping();
            } finally {
              redis.disconnect();
            }
          })
          .withTimeout(2500),
      () =>
        this.indicator
          .check('storage')
          .attempt(() => this.storage.disk('private').list({ limit: 1 }))
          .withTimeout(2500),
    ]);
  }
}
