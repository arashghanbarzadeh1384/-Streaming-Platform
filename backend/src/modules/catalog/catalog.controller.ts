import { Controller, Get, Param, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { Public } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { CatalogService } from './catalog.service.js';
import { listTitlesSchema, searchSchema } from './catalog.schemas.js';

@Public()
@Can.Anyone()
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('catalog/home')
  home() {
    return this.catalog.home();
  }

  @Get('catalog/trending')
  trending(@Query(new ZodValidationPipe(listTitlesSchema)) query: Record<string, unknown>) {
    return this.catalog.list({ ...(query as object), sort: 'trending' } as never);
  }

  @Get('catalog/featured')
  featured() {
    return this.catalog.featured();
  }

  @Get('catalog/collections')
  collections() {
    return this.catalog.getCollections();
  }

  @Get('catalog/genres')
  genres() {
    return this.catalog.getGenres();
  }

  @Get('catalog/categories')
  categories() {
    return this.catalog.getCategories();
  }

  @Get('catalog/recommendations')
  recommendations(@Query('profileId') profileId?: string) {
    return this.catalog.recommendations(profileId);
  }

  @Get('titles')
  titles(@Query(new ZodValidationPipe(listTitlesSchema)) query: Parameters<CatalogService['list']>[0]) {
    return this.catalog.list(query);
  }

  @Get('titles/:id/related')
  related(@Param('id') id: string, @Query('limit') limit?: string) {
    return this.catalog.related(id, Math.min(Number(limit) || 8, 24));
  }

  @Get('titles/:slug')
  title(@Param('slug') slug: string) {
    return this.catalog.getBySlug(slug);
  }

  @Get('search')
  search(@Query(new ZodValidationPipe(searchSchema)) query: Parameters<CatalogService['search']>[1] & { q: string }) {
    return this.catalog.search(query.q, query);
  }

  @Get('series/:id/seasons')
  seriesSeasons(@Param('id') id: string) {
    return this.catalog.seriesSeasons(id);
  }

  @Get('seasons/:id/episodes')
  seasonEpisodes(@Param('id') id: string) {
    return this.catalog.seasonEpisodes(id);
  }

  @Get('people/:id')
  person(@Param('id') id: string) {
    return this.catalog.person(id);
  }
}
