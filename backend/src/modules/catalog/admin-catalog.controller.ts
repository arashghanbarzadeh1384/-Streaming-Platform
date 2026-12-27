import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { AdminCatalogService } from './admin-catalog.service.js';
import {
  categoryInputSchema,
  collectionInputSchema,
  episodeInputSchema,
  genreInputSchema,
  listTitlesSchema,
  personInputSchema,
  reorderSchema,
  seasonInputSchema,
  titleInputSchema,
  titlePatchSchema,
} from './catalog.schemas.js';
import { TaxonomyService } from './taxonomy.service.js';

const can = (permission: string) => [permission] as const;

@Controller('admin/titles')
@Can(PermissionPolicy, 'can', () => can('titles.read'))
export class AdminTitlesController {
  constructor(private readonly titles: AdminCatalogService) {}

  @Get()
  list(@Query(new ZodValidationPipe(listTitlesSchema)) query: Parameters<AdminCatalogService['list']>[0]) {
    return this.titles.list(query);
  }

  @Post()
  @Can(PermissionPolicy, 'can', () => can('titles.create'))
  create(@Body(new ZodValidationPipe(titleInputSchema)) body: Parameters<AdminCatalogService['create']>[0]) {
    return this.titles.create(body);
  }

  @Post('bulk')
  @Can(PermissionPolicy, 'can', () => can('titles.update'))
  bulk(@Body() body: { ids: string[]; action: 'delete' | 'publish' | 'unpublish' | 'feature' | 'unfeature' }) {
    return this.titles.bulk(body.ids, body.action);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.titles.get(id);
  }

  @Patch(':id')
  @Can(PermissionPolicy, 'can', () => can('titles.update'))
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(titlePatchSchema)) body: Parameters<AdminCatalogService['update']>[1],
  ) {
    return this.titles.update(id, body);
  }

  @Delete(':id')
  @Can(PermissionPolicy, 'can', () => can('titles.delete'))
  remove(@Param('id') id: string) {
    return this.titles.remove(id);
  }

  @Post(':id/duplicate')
  @Can(PermissionPolicy, 'can', () => can('titles.create'))
  duplicate(@Param('id') id: string) {
    return this.titles.duplicate(id);
  }

  @Post(':id/publish')
  @Can(PermissionPolicy, 'can', () => can('titles.publish'))
  publish(@Param('id') id: string) {
    return this.titles.setStatus([id], 'published');
  }

  @Post(':id/unpublish')
  @Can(PermissionPolicy, 'can', () => can('titles.publish'))
  unpublish(@Param('id') id: string) {
    return this.titles.setStatus([id], 'draft');
  }

  @Post(':id/feature')
  @Can(PermissionPolicy, 'can', () => can('titles.update'))
  feature(@Param('id') id: string, @Body() body: { featured?: boolean }) {
    return this.titles.setFeatured([id], body.featured ?? true);
  }
}

@Controller('admin/series')
@Can(PermissionPolicy, 'can', () => can('series.manage'))
export class AdminSeriesController {
  constructor(private readonly titles: AdminCatalogService) {}

  @Get(':id/seasons')
  seasons(@Param('id') id: string) {
    return this.titles.listSeasons(id);
  }

  @Post(':id/seasons')
  createSeason(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(seasonInputSchema)) body: { number: number; title: string; year: number },
  ) {
    return this.titles.createSeason(id, body);
  }

  @Patch(':id/seasons/:seasonId')
  updateSeason(
    @Param('id') id: string,
    @Param('seasonId') seasonId: string,
    @Body(new ZodValidationPipe(seasonInputSchema.partial())) body: Partial<{ number: number; title: string; year: number }>,
  ) {
    return this.titles.updateSeason(id, seasonId, body);
  }

  @Delete(':id/seasons/:seasonId')
  deleteSeason(@Param('id') id: string, @Param('seasonId') seasonId: string) {
    return this.titles.deleteSeason(id, seasonId);
  }

  @Post(':id/seasons/reorder')
  reorderSeasons(@Param('id') id: string, @Body(new ZodValidationPipe(reorderSchema)) body: { ids: string[] }) {
    return this.titles.reorderSeasons(id, body.ids);
  }

  @Post(':id/seasons/:seasonId/episodes')
  @Can(PermissionPolicy, 'can', () => can('episodes.manage'))
  createEpisode(
    @Param('seasonId') seasonId: string,
    @Body(new ZodValidationPipe(episodeInputSchema)) body: Parameters<AdminCatalogService['createEpisode']>[1],
  ) {
    return this.titles.createEpisode(seasonId, body);
  }

  @Patch(':id/seasons/:seasonId/episodes/:episodeId')
  @Can(PermissionPolicy, 'can', () => can('episodes.manage'))
  updateEpisode(
    @Param('seasonId') seasonId: string,
    @Param('episodeId') episodeId: string,
    @Body(new ZodValidationPipe(episodeInputSchema.partial())) body: Parameters<AdminCatalogService['updateEpisode']>[2],
  ) {
    return this.titles.updateEpisode(seasonId, episodeId, body);
  }

  @Delete(':id/seasons/:seasonId/episodes/:episodeId')
  @Can(PermissionPolicy, 'can', () => can('episodes.manage'))
  deleteEpisode(@Param('seasonId') seasonId: string, @Param('episodeId') episodeId: string) {
    return this.titles.deleteEpisode(seasonId, episodeId);
  }

  @Post(':id/seasons/:seasonId/episodes/reorder')
  @Can(PermissionPolicy, 'can', () => can('episodes.manage'))
  reorderEpisodes(@Param('seasonId') seasonId: string, @Body(new ZodValidationPipe(reorderSchema)) body: { ids: string[] }) {
    return this.titles.reorderEpisodes(seasonId, body.ids);
  }
}

@Controller('admin/genres')
@Can(PermissionPolicy, 'can', () => can('genres.manage'))
export class AdminGenresController {
  constructor(private readonly taxonomy: TaxonomyService) {}

  @Get()
  list() {
    return this.taxonomy.genres();
  }

  @Post()
  create(@Body(new ZodValidationPipe(genreInputSchema)) body: Parameters<TaxonomyService['createGenre']>[0]) {
    return this.taxonomy.createGenre(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body(new ZodValidationPipe(genreInputSchema.partial())) body: Parameters<TaxonomyService['updateGenre']>[1]) {
    return this.taxonomy.updateGenre(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.taxonomy.deleteGenre(id);
  }
}

@Controller('admin/categories')
@Can(PermissionPolicy, 'can', () => can('categories.manage'))
export class AdminCategoriesController {
  constructor(private readonly taxonomy: TaxonomyService) {}

  @Get()
  list() {
    return this.taxonomy.categories();
  }

  @Post()
  create(@Body(new ZodValidationPipe(categoryInputSchema)) body: Parameters<TaxonomyService['createCategory']>[0]) {
    return this.taxonomy.createCategory(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body(new ZodValidationPipe(categoryInputSchema.partial())) body: Parameters<TaxonomyService['updateCategory']>[1]) {
    return this.taxonomy.updateCategory(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.taxonomy.deleteCategory(id);
  }
}

@Controller('admin/collections')
@Can(PermissionPolicy, 'can', () => can('collections.manage'))
export class AdminCollectionsController {
  constructor(private readonly taxonomy: TaxonomyService) {}

  @Get()
  list() {
    return this.taxonomy.collections();
  }

  @Post()
  create(@Body(new ZodValidationPipe(collectionInputSchema)) body: Parameters<TaxonomyService['createCollection']>[0]) {
    return this.taxonomy.createCollection(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body(new ZodValidationPipe(collectionInputSchema.partial())) body: Parameters<TaxonomyService['updateCollection']>[1]) {
    return this.taxonomy.updateCollection(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.taxonomy.deleteCollection(id);
  }

  @Post(':id/items')
  addItem(@Param('id') id: string, @Body() body: { titleId: string }) {
    return this.taxonomy.addCollectionItem(id, body.titleId);
  }

  @Delete(':id/items/:titleId')
  removeItem(@Param('id') id: string, @Param('titleId') titleId: string) {
    return this.taxonomy.removeCollectionItem(id, titleId);
  }

  @Post(':id/items/reorder')
  reorder(@Param('id') id: string, @Body(new ZodValidationPipe(reorderSchema)) body: { ids: string[] }) {
    return this.taxonomy.reorderCollectionItems(id, body.ids);
  }
}

@Controller('admin/people')
@Can(PermissionPolicy, 'canAny', () => [['titles.read', 'titles.update']] as never)
export class AdminPeopleController {
  constructor(private readonly taxonomy: TaxonomyService) {}

  @Get()
  list(@Query('q') query?: string) {
    return this.taxonomy.people(query);
  }

  @Post()
  create(@Body(new ZodValidationPipe(personInputSchema)) body: Parameters<TaxonomyService['createPerson']>[0]) {
    return this.taxonomy.createPerson(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body(new ZodValidationPipe(personInputSchema.partial())) body: Parameters<TaxonomyService['updatePerson']>[1]) {
    return this.taxonomy.updatePerson(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.taxonomy.deletePerson(id);
  }
}

@Controller('admin/homepage')
@Can(PermissionPolicy, 'can', () => can('settings.manage'))
export class AdminHomepageController {
  constructor(private readonly taxonomy: TaxonomyService) {}

  @Get()
  get() {
    return this.taxonomy.homepageSections();
  }

  @Put()
  update(
    @Body()
    body: {
      sections: Array<{
        key: string;
        label: string;
        order: number;
        visible: boolean;
        startsAt?: string | null;
        endsAt?: string | null;
        titleIds?: string[];
      }>;
    },
    @CurrentUser() _user: AuthUser,
  ) {
    return this.taxonomy.updateHomepageSections(body.sections);
  }
}
