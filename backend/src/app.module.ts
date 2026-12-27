import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthorizationGuard, AuthorizationModule } from '@nestjs/authorization';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { GlobalExceptionFilter } from './common/http-exception.filter.js';
import { ResponseInterceptor } from './common/response.interceptor.js';
import { validateEnv } from './config/env.js';
import { PrismaModule } from './database/prisma.module.js';
import { HealthModule } from './health/health.module.js';
import { EmailModule } from './infrastructure/email/email.module.js';
import { redisConnection } from './infrastructure/queue/bull.config.js';
import { AnalyticsModule } from './modules/analytics/analytics.module.js';
import { AuditInterceptor } from './modules/audit/audit.interceptor.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { AuthGuard, CsrfGuard } from './modules/auth/auth.guard.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { PermissionPolicy } from './modules/auth/permission.policy.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { EngagementModule } from './modules/engagement/engagement.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PlaybackModule } from './modules/playback/playback.module.js';
import { ProfilesModule } from './modules/profiles/profiles.module.js';
import { SettingsModule } from './modules/settings/settings.module.js';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module.js';
import { TmdbModule } from './modules/tmdb/tmdb.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ connection: redisConnection(config) }),
    }),
    AuthorizationModule.forRoot({
      globalGuard: false,
      policies: [PermissionPolicy],
      imports: [AuthModule],
    }),
    PrismaModule,
    EmailModule,
    AuthModule,
    CatalogModule,
    ProfilesModule,
    EngagementModule,
    SubscriptionsModule,
    MediaModule,
    PlaybackModule,
    NotificationsModule,
    AnalyticsModule,
    SettingsModule,
    AuditModule,
    TmdbModule,
    HealthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useExisting: AuthGuard },
    { provide: APP_GUARD, useExisting: CsrfGuard },
    { provide: APP_GUARD, useExisting: AuthorizationGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_INTERCEPTOR, useExisting: AuditInterceptor },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
})
export class AppModule {}
