import { Module } from '@nestjs/common';
import { EngagementModule } from '../engagement/engagement.module.js';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module.js';
import { AdminPlaybackController, PlaybackController } from './playback.controller.js';
import { PlaybackService } from './playback.service.js';

@Module({
  imports: [EngagementModule, SubscriptionsModule],
  controllers: [PlaybackController, AdminPlaybackController],
  providers: [PlaybackService],
  exports: [PlaybackService],
})
export class PlaybackModule {}
