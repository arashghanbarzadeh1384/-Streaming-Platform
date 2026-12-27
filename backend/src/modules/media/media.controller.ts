import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { MediaService } from './media.service.js';
import { completeUploadSchema, requestUploadSchema } from './media.schemas.js';

@Controller('media')
@Can(PermissionPolicy, 'canAny', () => [['titles.update', 'titles.create', 'episodes.manage']])
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('uploads')
  requestUpload(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(requestUploadSchema)) body: Parameters<MediaService['requestUpload']>[1],
  ) {
    return this.media.requestUpload(user.id, body);
  }

  @Post('uploads/complete')
  complete(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(completeUploadSchema)) body: { uploadId: string },
  ) {
    return this.media.completeUpload(user.id, body.uploadId);
  }

  @Get('uploads/:id')
  status(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.media.uploadStatus(user.id, id);
  }

  @Get('assets/:id/download')
  download(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.media.signedDownload(user.id, id);
  }
}
