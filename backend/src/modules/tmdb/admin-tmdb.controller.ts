import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Can } from '@nestjs/authorization';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { TmdbImportService } from './tmdb-import.service.js';
import { tmdbImportSchema, type TmdbImportInput } from './tmdb.schemas.js';

const can = (permission: string) => [permission] as const;

@Controller('admin/tmdb')
@Can(PermissionPolicy, 'can', () => can('titles.create'))
export class AdminTmdbController {
  constructor(private readonly importer: TmdbImportService) {}

  @Post('import')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  import(@Body(new ZodValidationPipe(tmdbImportSchema)) body: TmdbImportInput) {
    return this.importer.importTitle(body);
  }
}
