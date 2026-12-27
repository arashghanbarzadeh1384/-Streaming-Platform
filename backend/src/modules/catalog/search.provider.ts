import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { normalizePersian } from '../../common/utils.js';

export const SEARCH_PROVIDER = Symbol('SEARCH_PROVIDER');

export interface SearchProvider {
  searchTitleIds(query: string, options?: { type?: 'movie' | 'series'; limit?: number }): Promise<string[]>;
}

@Injectable()
export class PostgresSearchProvider implements SearchProvider {
  constructor(private readonly prisma: PrismaService) {}

  async searchTitleIds(
    query: string,
    options: { type?: 'movie' | 'series'; limit?: number } = {},
  ): Promise<string[]> {
    const normalized = normalizePersian(query);
    const limit = Math.min(options.limit ?? 200, 500);
    const type = options.type === 'movie' ? 'MOVIE' : options.type === 'series' ? 'SERIES' : null;
    try {
      const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
        SELECT t.id
        FROM "Title" t
        WHERE t."deletedAt" IS NULL
          AND t.status::text = 'PUBLISHED'
          AND (${type}::text IS NULL OR t.type::text = ${type})
          AND (
            to_tsvector(
              'simple',
              coalesce(t.title, '') || ' ' || coalesce(t."originalTitle", '') || ' ' || coalesce(t.description, '')
            ) @@ plainto_tsquery('simple', ${normalized})
            OR t.title ILIKE ${`%${query.trim()}%`}
            OR t."originalTitle" ILIKE ${`%${query.trim()}%`}
          )
        ORDER BY ts_rank(
          to_tsvector(
            'simple',
            coalesce(t.title, '') || ' ' || coalesce(t."originalTitle", '') || ' ' || coalesce(t.description, '')
          ),
          plainto_tsquery('simple', ${normalized})
        ) DESC, t.popularity DESC
        LIMIT ${limit}
      `;
      return rows.map((row) => row.id);
    } catch {
      const variants = [...new Set([query.trim(), normalized, query.replace(/ي/g, 'ی').replace(/ك/g, 'ک')])];
      const titles = await this.prisma.title.findMany({
        where: {
          deletedAt: null,
          status: 'PUBLISHED',
          ...(type ? { type } : {}),
          OR: variants.flatMap((variant) => [
            { title: { contains: variant, mode: 'insensitive' as const } },
            { originalTitle: { contains: variant, mode: 'insensitive' as const } },
            { description: { contains: variant, mode: 'insensitive' as const } },
          ]),
        },
        orderBy: [{ popularity: 'desc' }, { rating: 'desc' }],
        take: limit,
        select: { id: true },
      });
      return titles.map((title) => title.id);
    }
  }
}
