import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { MediaModule } from '../modules/media/media.module.js';
import { HealthController } from './health.controller.js';

@Module({
  imports: [TerminusModule, MediaModule],
  controllers: [HealthController],
})
export class HealthModule {}
