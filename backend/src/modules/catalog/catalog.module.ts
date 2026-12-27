import { Module } from '@nestjs/common';
import { AdminCatalogService } from './admin-catalog.service.js';
import {
  AdminCategoriesController,
  AdminCollectionsController,
  AdminGenresController,
  AdminHomepageController,
  AdminPeopleController,
  AdminSeriesController,
  AdminTitlesController,
} from './admin-catalog.controller.js';
import { CatalogController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';
import { PostgresSearchProvider, SEARCH_PROVIDER } from './search.provider.js';
import { TaxonomyService } from './taxonomy.service.js';

@Module({
  controllers: [
    CatalogController,
    AdminTitlesController,
    AdminSeriesController,
    AdminGenresController,
    AdminCategoriesController,
    AdminCollectionsController,
    AdminPeopleController,
    AdminHomepageController,
  ],
  providers: [
    CatalogService,
    AdminCatalogService,
    TaxonomyService,
    PostgresSearchProvider,
    { provide: SEARCH_PROVIDER, useExisting: PostgresSearchProvider },
  ],
  exports: [CatalogService, AdminCatalogService, TaxonomyService],
})
export class CatalogModule {}
