import { Module } from '@nestjs/common';
import { AdminTmdbController } from './admin-tmdb.controller.js';
import { TmdbClient } from './tmdb.client.js';
import { TmdbImportService } from './tmdb-import.service.js';
import { TmdbController } from './tmdb.controller.js';
import { TmdbService } from './tmdb.service.js';

@Module({
  controllers: [TmdbController, AdminTmdbController],
  providers: [TmdbClient, TmdbService, TmdbImportService],
  exports: [TmdbService, TmdbImportService],
})
export class TmdbModule {}
