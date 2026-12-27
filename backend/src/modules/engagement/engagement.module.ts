import { Module } from '@nestjs/common';
import {
  AdminReviewsController,
  ReactionsController,
  ReviewsController,
  WatchlistController,
  WatchProgressController,
} from './engagement.controller.js';
import { EngagementService } from './engagement.service.js';

@Module({
  controllers: [
    WatchlistController,
    WatchProgressController,
    ReactionsController,
    ReviewsController,
    AdminReviewsController,
  ],
  providers: [EngagementService],
  exports: [EngagementService],
})
export class EngagementModule {}
