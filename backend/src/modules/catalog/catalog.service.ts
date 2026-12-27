import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { paginationMeta } from '../../common/auth-user.js';
import { normalizePersian } from '../../common/utils.js';
import { PrismaService } from '../../database/prisma.service.js';
import { mapCategory, mapGenre, mapTitle, titleInclude } from './catalog.mapper.js';
import { SEARCH_PROVIDER, type SearchProvider } from './search.provider.js';

type ListInput = {
  q?: string;
  type?: 'movie' | 'series' | 'all';
  genre?: string;
  category?: string;
  year?: number;
  minRating?: number;
  maxRating?: number;
  sort?: 'popular' | 'rating' | 'newest' | 'title' | 'trending';
  page?: number;
  pageSize?: number;
  status?: 'draft' | 'scheduled' | 'published' | 'archived';
  featured?: boolean;
};

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(SEARCH_PROVIDER) private readonly searchProvider: SearchProvider,
  ) {}

  private buildWhere(filters: ListInput, admin = false): Prisma.TitleWhereInput {
    const where: Prisma.TitleWhereInput = {
      deletedAt: null,
      ...(admin
        ? filters.status
          ? { status: filters.status.toUpperCase() as Prisma.EnumContentStatusFilter['equals'] }
          : {}
        : { status: 'PUBLISHED' }),
      ...(filters.type && filters.type !== 'all'
        ? { type: filters.type === 'movie' ? 'MOVIE' : 'SERIES' }
        : {}),
      ...(filters.year ? { releaseYear: filters.year } : {}),
      ...(filters.featured !== undefined ? { featured: filters.featured } : {}),
      ...(filters.minRating !== undefined || filters.maxRating !== undefined
        ? {
            rating: {
              ...(filters.minRating !== undefined ? { gte: filters.minRating } : {}),
              ...(filters.maxRating !== undefined ? { lte: filters.maxRating } : {}),
            },
          }
        : {}),
      ...(filters.genre
        ? {
            genres: {
              some: {
                genre: {
                  OR: [{ id: filters.genre }, { slug: filters.genre }, { name: filters.genre }],
                },
              },
            },
          }
        : {}),
      ...(filters.category
        ? {
            categories: {
              some: {
                category: {
                  OR: [{ id: filters.category }, { slug: filters.category }, { name: filters.category }],
                },
              },
            },
          }
        : {}),
    };
    if (filters.q?.trim()) {
      const q = filters.q.trim();
      const normalized = normalizePersian(q);
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { originalTitle: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { title: { contains: normalized, mode: 'insensitive' } },
        { credits: { some: { person: { name: { contains: q, mode: 'insensitive' } } } } },
      ];
    }
    return where;
  }

  private orderBy(sort: ListInput['sort']): Prisma.TitleOrderByWithRelationInput[] {
    switch (sort) {
      case 'rating':
        return [{ rating: 'desc' }, { popularity: 'desc' }];
      case 'newest':
        return [{ releaseDate: 'desc' }, { createdAt: 'desc' }];
      case 'title':
        return [{ title: 'asc' }];
      case 'trending':
        return [{ trendingScore: 'desc' }, { popularity: 'desc' }];
      default:
        return [{ popularity: 'desc' }, { rating: 'desc' }];
    }
  }

  async list(filters: ListInput = {}, admin = false) {
    const page = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 24;
    const where = this.buildWhere(filters, admin);
    const [total, titles] = await this.prisma.$transaction([
      this.prisma.title.count({ where }),
      this.prisma.title.findMany({
        where,
        include: titleInclude,
        orderBy: this.orderBy(filters.sort),
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return {
      items: titles.map((title) => mapTitle(title, admin)),
      meta: paginationMeta(page, pageSize, total),
    };
  }

  async getBySlug(slug: string, admin = false) {
    const title = await this.prisma.title.findFirst({
      where: { slug, deletedAt: null },
      include: titleInclude,
    });
    if (!title || (!admin && title.status !== 'PUBLISHED')) {
      throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان موردنظر پیدا نشد.' });
    }
    return mapTitle(title, admin);
  }

  async getById(id: string, admin = false) {
    const title = await this.prisma.title.findFirst({
      where: { id, deletedAt: null },
      include: titleInclude,
    });
    if (!title || (!admin && title.status !== 'PUBLISHED')) {
      throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان موردنظر پیدا نشد.' });
    }
    return mapTitle(title, admin);
  }

  async featured(limit = 8) {
    const titles = await this.prisma.title.findMany({
      where: { deletedAt: null, status: 'PUBLISHED', featured: true },
      include: titleInclude,
      orderBy: [{ trendingScore: 'desc' }, { popularity: 'desc' }],
      take: limit,
    });
    return titles.map((title) => mapTitle(title));
  }

  async home() {
    const [sections, collections, genres, categories, featured] = await Promise.all([
      this.prisma.homepageSection.findMany({
        where: {
          visible: true,
          AND: [
            { OR: [{ startsAt: null }, { startsAt: { lte: new Date() } }] },
            { OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }] },
          ],
        },
        orderBy: { order: 'asc' },
        include: {
          items: {
            orderBy: { order: 'asc' },
            include: { title: { include: titleInclude } },
          },
        },
      }),
      this.getCollections(),
      this.getGenres(),
      this.getCategories(),
      this.featured(),
    ]);

    const configuredSections = sections
      .map((section) => ({
        key: section.key,
        label: section.label,
        items: section.items
          .filter((item) => item.title.status === 'PUBLISHED' && !item.title.deletedAt)
          .map((item) => mapTitle(item.title)),
      }))
      .filter((section) => section.items.length > 0);

    const fallbackSections =
      configuredSections.length > 0
        ? configuredSections
        : await this.defaultHomeSections();

    return {
      hero: featured[0] ?? fallbackSections[0]?.items[0] ?? null,
      featured,
      sections: fallbackSections,
      collections,
      genres,
      categories,
    };
  }

  private async defaultHomeSections() {
    const [trending, movies, series, recent, exclusive] = await Promise.all([
      this.list({ sort: 'trending', pageSize: 12 }),
      this.list({ type: 'movie', sort: 'popular', pageSize: 12 }),
      this.list({ type: 'series', sort: 'popular', pageSize: 12 }),
      this.list({ sort: 'newest', pageSize: 12 }),
      this.list({ featured: true, sort: 'popular', pageSize: 12 }),
    ]);
    return [
      { key: 'trending', label: 'داغ‌ترین‌ها', items: trending.items },
      { key: 'movies', label: 'فیلم‌های محبوب', items: movies.items },
      { key: 'series', label: 'سریال‌های محبوب', items: series.items },
      { key: 'recent', label: 'تازه‌ها', items: recent.items },
      { key: 'exclusive', label: 'پرده اورجینال', items: exclusive.items },
    ];
  }

  async getCollections() {
    const now = new Date();
    const collections = await this.prisma.collection.findMany({
      where: {
        visible: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
      include: {
        items: {
          orderBy: { order: 'asc' },
          include: { title: { include: titleInclude } },
        },
      },
    });
    return collections.map((collection) => ({
      id: collection.id,
      title: collection.title,
      slug: collection.slug,
      description: collection.description,
      image: collection.image ?? '',
      titleIds: collection.items.map((item) => item.titleId),
      items: collection.items
        .filter((item) => item.title.status === 'PUBLISHED' && !item.title.deletedAt)
        .map((item) => mapTitle(item.title)),
      order: collection.order,
      visible: collection.visible,
      featured: collection.featured,
      startsAt: collection.startsAt?.toISOString() ?? '',
      endsAt: collection.endsAt?.toISOString() ?? '',
    }));
  }

  async getGenres() {
    const genres = await this.prisma.genre.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { titles: true } } },
    });
    return genres.map(mapGenre);
  }

  async getCategories() {
    const categories = await this.prisma.category.findMany({
      where: { active: true },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { titles: true } } },
    });
    return categories.map(mapCategory);
  }

  async related(titleId: string, limit = 8) {
    const current = await this.prisma.title.findUnique({
      where: { id: titleId },
      include: { genres: true },
    });
    if (!current) return [];
    const genreIds = current.genres.map((item) => item.genreId);
    const titles = await this.prisma.title.findMany({
      where: {
        id: { not: titleId },
        deletedAt: null,
        status: 'PUBLISHED',
        OR: [
          ...(genreIds.length ? [{ genres: { some: { genreId: { in: genreIds } } } }] : []),
          { type: current.type },
        ],
      },
      include: titleInclude,
      orderBy: [{ rating: 'desc' }, { popularity: 'desc' }],
      take: limit,
    });
    return titles.map((title) => mapTitle(title));
  }

  async recommendations(profileId: string | undefined, limit = 12) {
    if (!profileId) {
      const popular = await this.list({ sort: 'rating', pageSize: limit });
      return popular.items;
    }
    const progress = await this.prisma.watchProgress.findMany({
      where: { profileId },
      orderBy: { lastWatchedAt: 'desc' },
      take: 8,
      include: { title: { include: { genres: true } } },
    });
    const genreIds = [...new Set(progress.flatMap((item) => item.title.genres.map((genre) => genre.genreId)))];
    const watchedIds = progress.map((item) => item.titleId);
    const titles = await this.prisma.title.findMany({
      where: {
        deletedAt: null,
        status: 'PUBLISHED',
        ...(watchedIds.length ? { id: { notIn: watchedIds } } : {}),
        ...(genreIds.length ? { genres: { some: { genreId: { in: genreIds } } } } : {}),
      },
      include: titleInclude,
      orderBy: [{ rating: 'desc' }, { popularity: 'desc' }],
      take: limit,
    });
    return titles.map((title) => mapTitle(title));
  }

  async search(query: string, options: { type?: 'movie' | 'series' | 'all'; page?: number; pageSize?: number } = {}) {
    const page = options.page ?? 1;
    const pageSize = options.pageSize ?? 20;
    const ids = await this.searchProvider.searchTitleIds(query, {
      type: options.type && options.type !== 'all' ? options.type : undefined,
      limit: 300,
    });
    const allTitles = ids.length
      ? await this.prisma.title.findMany({
          where: { id: { in: ids }, deletedAt: null, status: 'PUBLISHED' },
          include: titleInclude,
        })
      : [];
    const order = new Map(ids.map((id, index) => [id, index]));
    allTitles.sort((a, b) => (order.get(a.id) ?? 9999) - (order.get(b.id) ?? 9999));
    const normalized = normalizePersian(query);
    const [people, genres, collections] = await Promise.all([
      this.prisma.person.findMany({
        where: {
          OR: [
            { name: { contains: query.trim(), mode: 'insensitive' } },
            { name: { contains: normalized, mode: 'insensitive' } },
          ],
        },
        take: 8,
        include: { _count: { select: { credits: true } } },
      }),
      this.prisma.genre.findMany({
        where: {
          OR: [
            { name: { contains: query.trim(), mode: 'insensitive' } },
            { description: { contains: query.trim(), mode: 'insensitive' } },
          ],
        },
        take: 8,
        include: { _count: { select: { titles: true } } },
      }),
      this.prisma.collection.findMany({
        where: {
          visible: true,
          OR: [
            { title: { contains: query.trim(), mode: 'insensitive' } },
            { description: { contains: query.trim(), mode: 'insensitive' } },
          ],
        },
        take: 8,
      }),
    ]);
    const start = (page - 1) * pageSize;
    return {
      titles: allTitles.slice(start, start + pageSize).map((title) => mapTitle(title)),
      people: people.map((person) => ({
        id: person.id,
        name: person.name,
        image: person.image ?? '',
        contentCount: person._count.credits,
      })),
      genres: genres.map(mapGenre),
      collections: collections.map((collection) => ({
        id: collection.id,
        title: collection.title,
        slug: collection.slug,
        description: collection.description,
        image: collection.image ?? '',
      })),
      meta: paginationMeta(page, pageSize, allTitles.length),
    };
  }

  async seriesSeasons(seriesId: string) {
    const series = await this.prisma.series.findFirst({
      where: {
        OR: [{ id: seriesId }, { titleId: seriesId }, { title: { slug: seriesId } }],
        title: { deletedAt: null, status: 'PUBLISHED' },
      },
      include: {
        seasons: {
          orderBy: { number: 'asc' },
          include: { episodes: { orderBy: { number: 'asc' } } },
        },
      },
    });
    if (!series) {
      throw new NotFoundException({ code: 'SERIES_NOT_FOUND', message: 'سریال موردنظر پیدا نشد.' });
    }
    return series.seasons.map((season) => ({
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

  async seasonEpisodes(seasonId: string) {
    const season = await this.prisma.season.findUnique({
      where: { id: seasonId },
      include: { episodes: { orderBy: { number: 'asc' } } },
    });
    if (!season) {
      throw new NotFoundException({ code: 'SEASON_NOT_FOUND', message: 'فصل موردنظر پیدا نشد.' });
    }
    return season.episodes.map((episode) => ({
      id: episode.id,
      number: episode.number,
      title: episode.title,
      description: episode.description,
      duration: episode.duration,
      thumbnail: episode.thumbnail,
      releaseDate: episode.releaseDate.toISOString(),
      sourceUrl: episode.sourceUrl ?? '',
    }));
  }

  async person(id: string) {
    const person = await this.prisma.person.findUnique({
      where: { id },
      include: {
        credits: {
          include: { title: { include: titleInclude } },
          orderBy: { order: 'asc' },
        },
      },
    });
    if (!person) {
      throw new NotFoundException({ code: 'PERSON_NOT_FOUND', message: 'شخص موردنظر پیدا نشد.' });
    }
    return {
      id: person.id,
      name: person.name,
      biography: person.biography,
      image: person.image ?? '',
      birthYear: person.birthYear,
      role: person.credits[0]?.role.toLowerCase() ?? 'actor',
      contentIds: person.credits.map((credit) => credit.titleId),
      credits: person.credits
        .filter((credit) => credit.title.status === 'PUBLISHED' && !credit.title.deletedAt)
        .map((credit) => ({
          role: credit.role.toLowerCase(),
          characterName: credit.characterName,
          title: mapTitle(credit.title),
        })),
    };
  }
}
