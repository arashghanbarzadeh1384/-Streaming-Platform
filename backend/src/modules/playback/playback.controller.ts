import { BadRequestException, Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import type { Request } from 'express';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { PlaybackService } from './playback.service.js';
import { playbackProgressSchema, startPlaybackSchema } from './playback.schemas.js';

@Controller('playback')
@Can.Anyone()
export class PlaybackController {
  constructor(private readonly playback: PlaybackService) {}

  @Post('start')
  start(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(startPlaybackSchema)) body: { profileId: string; titleId?: string; episodeId?: string; deviceId?: string },
    @Req() request: Request,
  ) {
    if (!body.titleId) {
      if (!body.episodeId) {
        throw new BadRequestException({
          code: 'PLAYBACK_TARGET_REQUIRED',
          message: 'شناسه محتوا یا قسمت برای پخش الزامی است.',
        });
      }
      return this.playback.startEpisode(user.id, body.episodeId, body.profileId, body.deviceId, request.ip);
    }
    return this.playback.start(
      user.id,
      { profileId: body.profileId, titleId: body.titleId, episodeId: body.episodeId, deviceId: body.deviceId },
      request.ip,
    );
  }

  @Post(':episodeId/start')
  startEpisode(
    @CurrentUser() user: AuthUser,
    @Param('episodeId') episodeId: string,
    @Body() body: { profileId: string; deviceId?: string },
    @Req() request: Request,
  ) {
    return this.playback.startEpisode(user.id, episodeId, body.profileId, body.deviceId, request.ip);
  }

  @Patch(':sessionId/progress')
  progress(
    @CurrentUser() user: AuthUser,
    @Param('sessionId') sessionId: string,
    @Body(new ZodValidationPipe(playbackProgressSchema)) body: { positionSeconds: number; durationSeconds: number; device?: string },
  ) {
    return this.playback.progress(user.id, sessionId, body);
  }

  @Post(':sessionId/end')
  end(@CurrentUser() user: AuthUser, @Param('sessionId') sessionId: string) {
    return this.playback.end(user.id, sessionId);
  }

  @Get('sessions/:sessionId')
  session(@CurrentUser() user: AuthUser, @Param('sessionId') sessionId: string) {
    return this.playback.session(user.id, sessionId);
  }
}

@Controller('admin/playback')
@Can(PermissionPolicy, 'can', () => ['analytics.read'])
export class AdminPlaybackController {
  constructor(private readonly playback: PlaybackService) {}

  @Get('access-logs')
  logs(
    @Query('allowed') allowed?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.playback.accessLogs({
      allowed: allowed === undefined ? undefined : allowed === 'true',
      page: Math.max(1, Number(page) || 1),
      pageSize: Math.min(100, Math.max(1, Number(pageSize) || 20)),
    });
  }
}
