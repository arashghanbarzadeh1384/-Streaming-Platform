import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { slugify } from '../../common/utils.js';
import { PrismaService } from '../../database/prisma.service.js';
import { mapTitle, titleInclude } from './catalog.mapper.js';
import type { ListInput } from './catalog.types.js';
import { CatalogService } from './catalog.service.js';

type TitleInput = {
  title: string;
  originalTitle: string;
  slug?: string;
  type: 'movie' | 'series';
  description: string;
  shortDescription: string;
  poster: string;
  backdrop: string;
  trailerUrl?: string;
  releaseDate?: string;
  releaseYear: number;
  runtime: number;
  ageRating: string;
  rating: number;
  genres: string[];
  categories: string[];
  cast: string[];
  director?: string;
  creators: string[];
  productionCompany?: string;
  country?: string;
  languages: string[];
  subtitles: string[];
  quality: string;
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  featured: boolean;
  exclusive: boolean;
  trendingScore: number;
  popularity: number;
  views: number;
  watchHours: number;
  seoTitle?: string;
  seoDescription?: string;
  scheduledAt?: string;
};

@Injectable()
export class AdminCatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
  ) {}

  list(filters: ListInput) {
    return this.catalog.list(filters, true);
  }

  get(id: string) {
    return this.catalog.getById(id, true);
  }

  private async resolveGenres(tx: Prisma.TransactionClient, values: string[]) {
    const ids: string[] = [];
    for (const value of values) {
      if (!value.trim()) continue;
      let genre = await tx.genre.findFirst({
        where: { OR: [{ id: value }, { slug: value }, { name: value }] },
      });
      if (!genre) {
        genre = await tx.genre.create({
          data: {
            ...(value.startsWith('g-') ? { id: value } : {}),
            name: value,
            slug: slugify(value),
            description: `ژانر ${value}`,
            color: '#ff6b57',
          },
        });
      }
      ids.push(genre.id);
    }
    return [...new Set(ids)];
  }

  private async resolveCategories(tx: Prisma.TransactionClient, values: string[]) {
    const ids: string[] = [];
    for (const value of values) {
      if (!value.trim()) continue;
      let category = await tx.category.findFirst({
        where: { OR: [{ id: value }, { slug: value }, { name: value }] },
      });
      if (!category) {
        category = await tx.category.create({
          data: {
            ...(value.startsWith('cat-') ? { id: value } : {}),
            name: value,
            slug: slugify(value),
            description: `دسته‌بندی ${value}`,
            order: 0,
          },
        });
      }
      ids.push(category.id);
    }
    return [...new Set(ids)];
  }

  private async resolvePerson(tx: Prisma.TransactionClient, name: string) {
    const clean = name.trim();
    if (!clean) return null;
    const existing = await tx.person.findFirst({ where: { name: clean } });
    return existing ?? tx.person.create({ data: { name: clean, biography: '' } });
  }

  private async syncRelations(
    tx: Prisma.TransactionClient,
    titleId: string,
    input: Partial<TitleInput>,
  ): Promise<void> {
    if (input.genres) {
      const genreIds = await this.resolveGenres(tx, input.genres);
      await tx.titleGenre.deleteMany({ where: { titleId } });
      if (genreIds.length) {
        await tx.titleGenre.createMany({
          data: genreIds.map((genreId) => ({ titleId, genreId })),
          skipDuplicates: true,
        });
      }
    }
    if (input.categories) {
      const categoryIds = await this.resolveCategories(tx, input.categories);
      await tx.titleCategory.deleteMany({ where: { titleId } });
      if (categoryIds.length) {
        await tx.titleCategory.createMany({
          data: categoryIds.map((categoryId) => ({ titleId, categoryId })),
          skipDuplicates: true,
        });
      }
    }
    if (input.cast || input.director !== undefined || input.creators) {
      await tx.titleCredit.deleteMany({ where: { titleId } });
      const credits: Array<{ name: string; role: 'ACTOR' | 'DIRECTOR' | 'WRITER' | 'PRODUCER'; order: number }> = [];
      (input.cast ?? []).forEach((name, index) => credits.push({ name, role: 'ACTOR', order: index }));
      if (input.director) credits.push({ name: input.director, role: 'DIRECTOR', order: 0 });
      (input.creators ?? []).forEach((name, index) =>
        credits.push({ name, role: index % 2 === 0 ? 'WRITER' : 'PRODUCER', order: index }),
      );
      for (const credit of credits) {
        const person = await this.resolvePerson(tx, credit.name);
        if (!person) continue;
        await tx.titleCredit.upsert({
          where: {
            titleId_personId_role: { titleId, personId: person.id, role: credit.role },
          },
          create: {
            titleId,
            personId: person.id,
            role: credit.role,
            order: credit.order,
          },
          update: { order: credit.order },
        });
      }
    }
    if (input.subtitles) {
      await tx.subtitleTrack.deleteMany({ where: { titleId } });
      const unique = [...new Set(input.subtitles.filter(Boolean))];
      if (unique.length) {
        await tx.subtitleTrack.createMany({
          data: unique.map((label, index) => ({
            titleId,
            language: index === 0 ? 'fa' : `sub-${index + 1}`,
            label,
            storageKey: `subtitles/${titleId}/${index + 1}.vtt`,
            isDefault: index === 0,
          })),
        });
      }
    }
  }

  async create(input: TitleInput) {
    const slug = input.slug?.trim() || slugify(input.originalTitle);
    const duplicate = await this.prisma.title.findUnique({ where: { slug } });
    if (duplicate) {
      throw new BadRequestException({ code: 'SLUG_IN_USE', message: 'این نامک قبلاً استفاده شده است.' });
    }
    const releaseDate = input.releaseDate ? new Date(input.releaseDate) : new Date(`${input.releaseYear}-01-01`);
    const status = input.status.toUpperCase() as 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';
    const created = await this.prisma.$transaction(async (tx) => {
      const title = await tx.title.create({
        data: {
          slug,
          type: input.type === 'movie' ? 'MOVIE' : 'SERIES',
          title: input.title,
          originalTitle: input.originalTitle,
          description: input.description,
          shortDescription: input.shortDescription,
          poster: input.poster,
          backdrop: input.backdrop,
          trailerUrl: input.trailerUrl || null,
          releaseDate,
          releaseYear: input.releaseYear,
          runtime: input.runtime,
          ageRating: input.ageRating,
          rating: input.rating,
          popularity: input.popularity,
          trendingScore: input.trendingScore,
          views: input.views,
          watchHours: input.watchHours,
          productionCompany: input.productionCompany || null,
          country: input.country || null,
          language: input.languages[0] || 'fa',
          quality: input.quality,
          status,
          featured: input.featured,
          exclusive: input.exclusive,
          seoTitle: input.seoTitle || null,
          seoDescription: input.seoDescription || null,
          publishedAt: status === 'PUBLISHED' ? new Date() : null,
          scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
          ...(input.type === 'movie'
            ? { movie: { create: { runtime: input.runtime } } }
            : { series: { create: {} } }),
        },
      });
      await this.syncRelations(tx, title.id, input);
      return tx.title.findUniqueOrThrow({ where: { id: title.id }, include: titleInclude });
    });
    return mapTitle(created, true);
  }

  async update(id: string, input: Partial<TitleInput>) {
    const existing = await this.prisma.title.findFirst({ where: { id, deletedAt: null } });
    if (!existing) {
      throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان موردنظر پیدا نشد.' });
    }
    if (input.slug && input.slug !== existing.slug) {
      const duplicate = await this.prisma.title.findUnique({ where: { slug: input.slug } });
      if (duplicate) {
        throw new BadRequestException({ code: 'SLUG_IN_USE', message: 'این نامک قبلاً استفاده شده است.' });
      }
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const status = input.status?.toUpperCase() as 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED' | undefined;
      await tx.title.update({
        where: { id },
        data: {
          ...(input.slug !== undefined ? { slug: input.slug } : {}),
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.originalTitle !== undefined ? { originalTitle: input.originalTitle } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.shortDescription !== undefined ? { shortDescription: input.shortDescription } : {}),
          ...(input.poster !== undefined ? { poster: input.poster } : {}),
          ...(input.backdrop !== undefined ? { backdrop: input.backdrop } : {}),
          ...(input.trailerUrl !== undefined ? { trailerUrl: input.trailerUrl || null } : {}),
          ...(input.releaseDate ? { releaseDate: new Date(input.releaseDate) } : {}),
          ...(input.releaseYear !== undefined ? { releaseYear: input.releaseYear } : {}),
          ...(input.runtime !== undefined ? { runtime: input.runtime } : {}),
          ...(input.ageRating !== undefined ? { ageRating: input.ageRating } : {}),
          ...(input.rating !== undefined ? { rating: input.rating } : {}),
          ...(input.popularity !== undefined ? { popularity: input.popularity } : {}),
          ...(input.trendingScore !== undefined ? { trendingScore: input.trendingScore } : {}),
          ...(input.views !== undefined ? { views: input.views } : {}),
          ...(input.watchHours !== undefined ? { watchHours: input.watchHours } : {}),
          ...(input.productionCompany !== undefined ? { productionCompany: input.productionCompany || null } : {}),
          ...(input.country !== undefined ? { country: input.country || null } : {}),
          ...(input.languages !== undefined ? { language: input.languages[0] || 'fa' } : {}),
          ...(input.quality !== undefined ? { quality: input.quality } : {}),
          ...(status ? { status } : {}),
          ...(input.featured !== undefined ? { featured: input.featured } : {}),
          ...(input.exclusive !== undefined ? { exclusive: input.exclusive } : {}),
          ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle || null } : {}),
          ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription || null } : {}),
          ...(input.scheduledAt !== undefined
            ? { scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null }
            : {}),
          ...(status === 'PUBLISHED' && existing.status !== 'PUBLISHED' ? { publishedAt: new Date() } : {}),
        },
      });
      if (input.runtime !== undefined) {
        await tx.movie.updateMany({ where: { titleId: id }, data: { runtime: input.runtime } });
      }
      await this.syncRelations(tx, id, input);
      return tx.title.findUniqueOrThrow({ where: { id }, include: titleInclude });
    });
    return mapTitle(updated, true);
  }

  async remove(id: string) {
    const result = await this.prisma.title.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date(), status: 'ARCHIVED', featured: false },
    });
    if (result.count === 0) {
      throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان موردنظر پیدا نشد.' });
    }
    return { deleted: true };
  }

  async setStatus(ids: string[], status: 'draft' | 'published' | 'archived' | 'scheduled') {
    const upper = status.toUpperCase() as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | 'SCHEDULED';
    const result = await this.prisma.title.updateMany({
      where: { id: { in: ids }, deletedAt: null },
      data: {
        status: upper,
        ...(upper === 'PUBLISHED' ? { publishedAt: new Date() } : {}),
      },
    });
    return { updated: result.count };
  }

  async setFeatured(ids: string[], featured: boolean) {
    const result = await this.prisma.title.updateMany({
      where: { id: { in: ids }, deletedAt: null },
      data: { featured },
    });
    return { updated: result.count };
  }

  async duplicate(id: string) {
    const source = await this.prisma.title.findFirst({
      where: { id, deletedAt: null },
      include: titleInclude,
    });
    if (!source) {
      throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان موردنظر پیدا نشد.' });
    }
    const baseSlug = `${source.slug}-copy`;
    let slug = baseSlug;
    let counter = 2;
    while (await this.prisma.title.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`;
    }
    const input: TitleInput = {
      title: `${source.title} (کپی)`,
      originalTitle: source.originalTitle,
      slug,
      type: source.type === 'MOVIE' ? 'movie' : 'series',
      description: source.description,
      shortDescription: source.shortDescription,
      poster: source.poster,
      backdrop: source.backdrop,
      trailerUrl: source.trailerUrl ?? '',
      releaseDate: source.releaseDate.toISOString(),
      releaseYear: source.releaseYear,
      runtime: source.runtime,
      ageRating: source.ageRating,
      rating: source.rating,
      genres: source.genres.map((item) => item.genreId),
      categories: source.categories.map((item) => item.categoryId),
      cast: source.credits.filter((item) => item.role === 'ACTOR').map((item) => item.person.name),
      director: source.credits.find((item) => item.role === 'DIRECTOR')?.person.name ?? '',
      creators: source.credits
        .filter((item) => item.role === 'WRITER' || item.role === 'PRODUCER')
        .map((item) => item.person.name),
      productionCompany: source.productionCompany ?? '',
      country: source.country ?? '',
      languages: [source.language],
      subtitles: source.subtitles.map((item) => item.label),
      quality: source.quality,
      status: 'draft',
      featured: false,
      exclusive: source.exclusive,
      trendingScore: 0,
      popularity: 0,
      views: 0,
      watchHours: 0,
      seoTitle: source.seoTitle ?? '',
      seoDescription: source.seoDescription ?? '',
    };
    return this.create(input);
  }

  async bulk(ids: string[], action: 'delete' | 'publish' | 'unpublish' | 'feature' | 'unfeature') {
    if (!ids.length) throw new BadRequestException({ code: 'EMPTY_SELECTION', message: 'موردی انتخاب نشده است.' });
    switch (action) {
      case 'delete':
        await this.prisma.title.updateMany({
          where: { id: { in: ids }, deletedAt: null },
          data: { deletedAt: new Date(), status: 'ARCHIVED', featured: false },
        });
        break;
      case 'publish':
        return this.setStatus(ids, 'published');
      case 'unpublish':
        return this.setStatus(ids, 'draft');
      case 'feature':
        return this.setFeatured(ids, true);
      case 'unfeature':
        return this.setFeatured(ids, false);
    }
    return { updated: ids.length };
  }

  private async resolveSeries(seriesId: string) {
    const series = await this.prisma.series.findFirst({
      where: { OR: [{ id: seriesId }, { titleId: seriesId }] },
      include: { title: true },
    });
    if (!series) {
      throw new NotFoundException({ code: 'SERIES_NOT_FOUND', message: 'سریال موردنظر پیدا نشد.' });
    }
    return series;
  }

  async listSeasons(seriesId: string) {
    const series = await this.resolveSeries(seriesId);
    const seasons = await this.prisma.season.findMany({
      where: { seriesId: series.id },
      orderBy: { number: 'asc' },
      include: { episodes: { orderBy: { number: 'asc' } } },
    });
    return seasons.map((season) => ({
      id: season.id,
      number: season.number,
      title: season.title,
      year: season.year,
      episodes: season.episodes.map((episode) => ({
        id: episode.id,
        number: episode.number,
        title: episode.title,
        description: episode.description,
        duration: episode.duration,
        thumbnail: episode.thumbnail,
        releaseDate: episode.releaseDate.toISOString(),
        sourceUrl: episode.sourceUrl ?? '',
      })),
    }));
  }

  async createSeason(seriesId: string, input: { number: number; title: string; year: number }) {
    const series = await this.resolveSeries(seriesId);
    const season = await this.prisma.season.create({
      data: { seriesId: series.id, ...input },
      include: { episodes: true },
    });
    return { ...season, episodes: [] };
  }

  async updateSeason(seriesId: string, seasonId: string, input: Partial<{ number: number; title: string; year: number }>) {
    const series = await this.resolveSeries(seriesId);
    const result = await this.prisma.season.updateMany({
      where: { id: seasonId, seriesId: series.id },
      data: input,
    });
    if (!result.count) throw new NotFoundException({ code: 'SEASON_NOT_FOUND', message: 'فصل موردنظر پیدا نشد.' });
    return this.prisma.season.findUniqueOrThrow({ where: { id: seasonId }, include: { episodes: true } });
  }

  async deleteSeason(seriesId: string, seasonId: string) {
    const series = await this.resolveSeries(seriesId);
    const result = await this.prisma.season.deleteMany({ where: { id: seasonId, seriesId: series.id } });
    if (!result.count) throw new NotFoundException({ code: 'SEASON_NOT_FOUND', message: 'فصل موردنظر پیدا نشد.' });
    return { deleted: true };
  }

  async reorderSeasons(seriesId: string, ids: string[]) {
    const series = await this.resolveSeries(seriesId);
    await this.prisma.$transaction(
      ids.map((id, index) =>
        this.prisma.season.updateMany({
          where: { id, seriesId: series.id },
          data: { number: index + 1 },
        }),
      ),
    );
    return this.listSeasons(seriesId);
  }

  async createEpisode(seasonId: string, input: {
    number: number;
    title: string;
    description: string;
    duration: number;
    thumbnail: string;
    releaseDate?: string;
    sourceUrl?: string;
  }) {
    const season = await this.prisma.season.findUnique({ where: { id: seasonId } });
    if (!season) throw new NotFoundException({ code: 'SEASON_NOT_FOUND', message: 'فصل موردنظر پیدا نشد.' });
    return this.prisma.episode.create({
      data: {
        seasonId,
        number: input.number,
        title: input.title,
        description: input.description,
        duration: input.duration,
        thumbnail: input.thumbnail,
        releaseDate: input.releaseDate ? new Date(input.releaseDate) : new Date(),
        sourceUrl: input.sourceUrl ?? null,
      },
    });
  }

  async updateEpisode(seasonId: string, episodeId: string, input: Partial<{
    number: number;
    title: string;
    description: string;
    duration: number;
    thumbnail: string;
    releaseDate: string;
    sourceUrl: string;
  }>) {
    const result = await this.prisma.episode.updateMany({
      where: { id: episodeId, seasonId },
      data: {
        ...(input.number !== undefined ? { number: input.number } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.duration !== undefined ? { duration: input.duration } : {}),
        ...(input.thumbnail !== undefined ? { thumbnail: input.thumbnail } : {}),
        ...(input.releaseDate ? { releaseDate: new Date(input.releaseDate) } : {}),
        ...(input.sourceUrl !== undefined ? { sourceUrl: input.sourceUrl || null } : {}),
      },
    });
    if (!result.count) throw new NotFoundException({ code: 'EPISODE_NOT_FOUND', message: 'قسمت موردنظر پیدا نشد.' });
    return this.prisma.episode.findUniqueOrThrow({ where: { id: episodeId } });
  }

  async deleteEpisode(seasonId: string, episodeId: string) {
    const result = await this.prisma.episode.deleteMany({ where: { id: episodeId, seasonId } });
    if (!result.count) throw new NotFoundException({ code: 'EPISODE_NOT_FOUND', message: 'قسمت موردنظر پیدا نشد.' });
    return { deleted: true };
  }

  async reorderEpisodes(seasonId: string, ids: string[]) {
    await this.prisma.$transaction(
      ids.map((id, index) =>
        this.prisma.episode.updateMany({ where: { id, seasonId }, data: { number: index + 1 } }),
      ),
    );
    return this.prisma.episode.findMany({ where: { seasonId }, orderBy: { number: 'asc' } });
  }
}
