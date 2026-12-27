import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { ProfilesService } from './profiles.service.js';
import { preferenceSchema, profileInputSchema, profilePatchSchema } from './profiles.schemas.js';

@Controller('profiles')
@Can.Anyone()
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.profiles.list(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(profileInputSchema)) body: Parameters<ProfilesService['create']>[1]) {
    return this.profiles.create(user.id, body);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.profiles.get(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(profilePatchSchema)) body: Parameters<ProfilesService['update']>[2],
  ) {
    return this.profiles.update(user.id, id, body);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.profiles.remove(user.id, id);
  }

  @Patch(':id/preferences')
  preferences(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(preferenceSchema)) body: Parameters<ProfilesService['updatePreferences']>[2],
  ) {
    return this.profiles.updatePreferences(user.id, id, body);
  }

  @Get(':id/history')
  history(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.profiles.history(user.id, id);
  }
}
