import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { parseTmdbYear } from './tmdb.mapper.js';
import type { TmdbImportInput } from './tmdb.schemas.js';
import { TmdbService } from './tmdb.service.js';
import type { TmdbGenre, TmdbSeasonDetails, TmdbTitleDetails } from './tmdb.types.js';

const DEFAULT_POSTER = '/images/posters/poster-01.svg';
const DEFAULT_BACKDROP = '/images/backdrops/backdrop-01.svg';
const MAX_SEASONS_PER_IMPORT = 20;

export interface TmdbImportResult {
  created: boolean;
  titleId: string;
  slug: string;
  seasonsImported: number;
  episodesImported: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

function truncate(value: string, max: number): string {
  const clean = value.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function toDate(value: string | null | undefined, fallbackYear: number): Date {
  if (value) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(`${fallbackYear}-01-01`);
}

@Injectable()
export class TmdbImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tmdb: TmdbService,
  ) {}

  async importTitle(input: TmdbImportInput): Promise<TmdbImportResult> {
    const details =
      input.mediaType === 'movie'
        ? await this.tmdb.movieDetails(input.tmdbId)
        : await this.tmdb.tvDetails(input.tmdbId);

    const seasonDetails =
      input.mediaType === 'series' ? await this.fetchSeasons(input.tmdbId, details, input) : [];

    const slug = `tmdb-${input.mediaType === 'movie' ? 'movie' : 'tv'}-${input.tmdbId}`;
    const releaseYear = details.releaseYear ?? new Date().getFullYear();
    const description =
      details.overview.trim() || `${details.title} — اطلاعات این عنوان از TMDB وارد شده است.`;
    const shortDescription = truncate(description, 220);
    const runtime = clamp(details.runtime ?? (input.mediaType === 'movie' ? 100 : 45), 1, 1000);
    const rating = clamp(Math.round(details.rating * 10) / 10, 0, 10);
    const seoTitle = `${details.title} | پرده`;
    const seoDescription = truncate(description, 300);

    const result = await this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.title.findUnique({ where: { slug } });
        const baseData = {
          type: (input.mediaType === 'movie' ? 'MOVIE' : 'SERIES') as 'MOVIE' | 'SERIES',
          title: details.title,
          originalTitle: details.originalTitle || details.title,
          description,
          shortDescription,
          poster: details.posterUrl || DEFAULT_POSTER,
          backdrop: details.backdropUrl || details.posterUrl || DEFAULT_BACKDROP,
          trailerUrl: null,
          releaseDate: toDate(details.releaseDate, releaseYear),
          releaseYear,
          runtime,
          ageRating: details.ageRating || '+12',
          rating,
          popularity: details.popularity,
          trendingScore: details.popularity,
          productionCompany: details.productionCompanies[0] ?? null,
          country: details.countries[0] ?? null,
          language: details.originalLanguage || 'fa',
          quality: '1080p',
          seoTitle,
          seoDescription,
        };

        let titleId: string;
        let created: boolean;

        if (existing) {
          created = false;
          titleId = existing.id;
          await tx.title.update({
            where: { id: existing.id },
            data: {
              ...baseData,
              deletedAt: null,
              ...(input.publish
                ? {
                    status: 'PUBLISHED' as const,
                    publishedAt: existing.publishedAt ?? new Date(),
                  }
                : {}),
            },
          });
        } else {
          created = true;
          const title = await tx.title.create({
            data: {
              ...baseData,
              slug,
              status: input.publish ? 'PUBLISHED' : 'DRAFT',
              publishedAt: input.publish ? new Date() : null,
              featured: false,
              exclusive: false,
              views: 0,
              watchHours: 0,
            },
          });
          titleId = title.id;
        }

        await this.syncGenres(tx, titleId, details.genres);
        await this.syncCredits(tx, titleId, details);
        await this.syncTranslations(tx, titleId, {
          title: details.title,
          description,
          shortDescription,
          seoTitle,
          seoDescription,
        });

        let episodesImported = 0;
        if (input.mediaType === 'movie') {
          await tx.movie.upsert({
            where: { titleId },
            create: { titleId, runtime },
            update: { runtime },
          });
        } else {
          const series = await tx.series.upsert({
            where: { titleId },
            create: { titleId },
            update: {},
          });
          for (const season of seasonDetails) {
            const seasonYear = parseTmdbYear(season.airDate) ?? releaseYear;
            const seasonRow = await tx.season.upsert({
              where: { seriesId_number: { seriesId: series.id, number: season.seasonNumber } },
              create: {
                seriesId: series.id,
                number: season.seasonNumber,
                title: season.title,
                year: seasonYear,
              },
              update: { title: season.title, year: seasonYear },
            });
            for (const episode of season.episodes) {
              const episodeYear = parseTmdbYear(episode.airDate) ?? seasonYear;
              const episodeDescription =
                episode.overview.trim() || `${episode.title} — توضیحات این قسمت به‌زودی تکمیل می‌شود.`;
              const episodeData = {
                title: episode.title,
                description: episodeDescription,
                duration: clamp(episode.runtime ?? 45, 1, 600),
                thumbnail: episode.stillUrl || details.backdropUrl || DEFAULT_BACKDROP,
                releaseDate: toDate(episode.airDate, episodeYear),
              };
              await tx.episode.upsert({
                where: { seasonId_number: { seasonId: seasonRow.id, number: episode.episodeNumber } },
                create: {
                  seasonId: seasonRow.id,
                  number: episode.episodeNumber,
                  ...episodeData,
                  sourceUrl: null,
                },
                update: episodeData,
              });
              episodesImported += 1;
            }
          }
        }

        return {
          created,
          titleId,
          slug,
          seasonsImported: seasonDetails.length,
          episodesImported,
        };
      },
      { timeout: 30_000, maxWait: 10_000 },
    );

    return result;
  }

  private async fetchSeasons(
    tmdbId: number,
    details: TmdbTitleDetails,
    input: TmdbImportInput,
  ): Promise<TmdbSeasonDetails[]> {
    const available = details.seasons ?? [];
    let numbers: number[];
    if (input.seasons?.length) {
      numbers = [...new Set(input.seasons)];
    } else {
      numbers = available
        .filter((season) => input.includeSpecials || season.seasonNumber !== 0)
        .map((season) => season.seasonNumber)
        .slice(0, MAX_SEASONS_PER_IMPORT);
    }
    numbers = [...new Set(numbers)].sort((a, b) => a - b);

    const seasons: TmdbSeasonDetails[] = [];
    for (const seasonNumber of numbers) {
      seasons.push(await this.tmdb.seasonDetails(tmdbId, seasonNumber));
    }
    return seasons;
  }

  private async resolveGenre(tx: Prisma.TransactionClient, genre: TmdbGenre): Promise<string> {
    const slug = `tmdb-genre-${genre.id}`;
    const bySlug = await tx.genre.findUnique({ where: { slug } });
    if (bySlug) return bySlug.id;
    const byName = await tx.genre.findFirst({ where: { name: genre.name } });
    if (byName) return byName.id;
    const created = await tx.genre.create({
      data: {
        name: genre.name,
        slug,
        description: `ژانر ${genre.name}`,
        color: '#ff6b57',
      },
    });
    return created.id;
  }

  private async syncGenres(tx: Prisma.TransactionClient, titleId: string, genres: TmdbGenre[]): Promise<void> {
    const genreIds: string[] = [];
    for (const genre of genres) {
      genreIds.push(await this.resolveGenre(tx, genre));
    }
    await tx.titleGenre.deleteMany({ where: { titleId } });
    const uniqueIds = [...new Set(genreIds)];
    if (uniqueIds.length) {
      await tx.titleGenre.createMany({
        data: uniqueIds.map((genreId) => ({ titleId, genreId })),
        skipDuplicates: true,
      });
    }
  }

  private async resolvePerson(
    tx: Prisma.TransactionClient,
    name: string,
    image?: string,
  ): Promise<{ id: string } | null> {
    const clean = name.trim();
    if (!clean) return null;
    const existing = await tx.person.findFirst({ where: { name: clean } });
    if (existing) return existing;
    return tx.person.create({
      data: { name: clean, biography: '', image: image || null },
    });
  }

  private async syncCredits(tx: Prisma.TransactionClient, titleId: string, details: TmdbTitleDetails): Promise<void> {
    await tx.titleCredit.deleteMany({ where: { titleId } });
    const seen = new Set<string>();

    for (const member of details.cast) {
      const person = await this.resolvePerson(tx, member.name, member.profileUrl || undefined);
      if (!person) continue;
      const key = `${person.id}:ACTOR`;
      if (seen.has(key)) continue;
      seen.add(key);
      await tx.titleCredit.create({
        data: {
          titleId,
          personId: person.id,
          role: 'ACTOR',
          characterName: member.character || null,
          order: member.order,
        },
      });
    }

    for (const name of details.directors) {
      const person = await this.resolvePerson(tx, name);
      if (!person) continue;
      const key = `${person.id}:DIRECTOR`;
      if (seen.has(key)) continue;
      seen.add(key);
      await tx.titleCredit.create({
        data: { titleId, personId: person.id, role: 'DIRECTOR', order: 0 },
      });
    }

    for (const [index, name] of details.creators.entries()) {
      const person = await this.resolvePerson(tx, name);
      if (!person) continue;
      const key = `${person.id}:WRITER`;
      if (seen.has(key)) continue;
      seen.add(key);
      await tx.titleCredit.create({
        data: { titleId, personId: person.id, role: 'WRITER', order: index },
      });
    }
  }

  private async syncTranslations(
    tx: Prisma.TransactionClient,
    titleId: string,
    data: { title: string; description: string; shortDescription: string; seoTitle: string; seoDescription: string },
  ): Promise<void> {
    for (const locale of ['fa-IR', 'en-US']) {
      await tx.titleTranslation.upsert({
        where: { titleId_locale: { titleId, locale } },
        create: { titleId, locale, ...data },
        update: data,
      });
    }
  }
}
