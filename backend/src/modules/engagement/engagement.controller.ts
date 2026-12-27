import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, Public } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { EngagementService } from './engagement.service.js';
import {
  progressInputSchema,
  reactionInputSchema,
  reviewInputSchema,
  reviewReportSchema,
  watchlistInputSchema,
} from './engagement.schemas.js';

@Controller('watchlist')
@Can.Anyone()
export class WatchlistController {
  constructor(private readonly engagement: EngagementService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query('profileId') profileId: string) {
    return this.engagement.watchlist(user.id, profileId);
  }

  @Post()
  toggle(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(watchlistInputSchema)) body: { profileId: string; titleId: string }) {
    return this.engagement.toggleWatchlist(user.id, body.profileId, body.titleId);
  }

  @Post('add')
  add(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(watchlistInputSchema)) body: { profileId: string; titleId: string }) {
    return this.engagement.addToWatchlist(user.id, body.profileId, body.titleId);
  }

  @Delete(':titleId')
  remove(@CurrentUser() user: AuthUser, @Param('titleId') titleId: string, @Query('profileId') profileId: string) {
    return this.engagement.removeFromWatchlist(user.id, profileId, titleId);
  }
}

@Controller('watch-progress')
@Can.Anyone()
export class WatchProgressController {
  constructor(private readonly engagement: EngagementService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query('profileId') profileId: string) {
    return this.engagement.progress(user.id, profileId);
  }

  @Post()
  update(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(progressInputSchema)) body: Parameters<EngagementService['updateProgress']>[1]) {
    return this.engagement.updateProgress(user.id, body);
  }

  @Delete('clear')
  clear(@CurrentUser() user: AuthUser, @Query('profileId') profileId: string) {
    return this.engagement.clearProgress(user.id, profileId);
  }

  @Delete(':titleId')
  remove(@CurrentUser() user: AuthUser, @Param('titleId') titleId: string, @Query('profileId') profileId: string) {
    return this.engagement.removeProgress(user.id, profileId, titleId);
  }
}

@Controller('reactions')
@Can.Anyone()
export class ReactionsController {
  constructor(private readonly engagement: EngagementService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query('profileId') profileId: string) {
    return this.engagement.reactions(user.id, profileId);
  }

  @Post()
  set(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(reactionInputSchema)) body: { profileId: string; titleId: string; type: 'like' | 'dislike' }) {
    return this.engagement.setReaction(user.id, body.profileId, body.titleId, body.type);
  }
}

@Controller('reviews')
@Can.Anyone()
export class ReviewsController {
  constructor(private readonly engagement: EngagementService) {}

  @Public()
  @Get()
  list(@Query('titleId') titleId: string) {
    return this.engagement.reviewsForTitle(titleId);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(reviewInputSchema)) body: Parameters<EngagementService['createReview']>[1]) {
    return this.engagement.createReview(user.id, body);
  }

  @Post(':id/report')
  report(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body(new ZodValidationPipe(reviewReportSchema)) body: { reason: string; details?: string }) {
    return this.engagement.reportReview(user.id, id, body);
  }
}

@Controller('admin/reviews')
@Can(PermissionPolicy, 'can', () => ['reviews.moderate'])
export class AdminReviewsController {
  constructor(private readonly engagement: EngagementService) {}

  @Get()
  list(
    @Query('q') q?: string,
    @Query('status') status?: 'pending' | 'approved' | 'rejected' | 'hidden',
    @Query('titleId') titleId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.engagement.adminReviews({
      q,
      status,
      titleId,
      page: Math.max(1, Number(page) || 1),
      pageSize: Math.min(100, Math.max(1, Number(pageSize) || 20)),
    });
  }

  @Patch(':id')
  moderate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { status: 'approved' | 'rejected' | 'hidden' | 'pending'; note?: string },
  ) {
    return this.engagement.moderateReview(user.id, id, body.status, body.note);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.engagement.deleteReview(id);
  }
}
