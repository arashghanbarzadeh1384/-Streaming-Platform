import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { validateEnv } from '../config/env.js';
import { PrismaModule } from '../database/prisma.module.js';
import { redisConnection } from '../infrastructure/queue/bull.config.js';
import { MediaModule } from '../modules/media/media.module.js';
import { VideoProcessingProcessor } from './video-processing.processor.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ connection: redisConnection(config) }),
    }),
    MediaModule,
  ],
  providers: [VideoProcessingProcessor],
})
export class WorkerModule {}
