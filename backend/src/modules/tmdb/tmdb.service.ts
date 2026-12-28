import { Injectable } from '@nestjs/common';
import { TmdbClient } from './tmdb.client.js';
import type { TmdbDiscoverInput } from './tmdb.schemas.js';
import {
  mapEpisodeDetails,
  mapGenreList,
  mapMovieDetails,
  mapPreview,
  mapSeasonDetails,
  mapTvDetails,
} from './tmdb.mapper.js';
import type {
  TmdbEpisodeDetails,
  TmdbGenre,
  TmdbHomeSections,
  TmdbMediaType,
  TmdbPage,
  TmdbRawEpisode,
  TmdbRawGenreList,
  TmdbRawListItem,
  TmdbRawMovieDetails,
  TmdbRawPage,
  TmdbRawSeasonDetails,
  TmdbRawTvDetails,
  TmdbRawTranslations,
  TmdbSeasonDetails,
  TmdbTitleDetails,
  TmdbTitlePreview,
} from './tmdb.types.js';

type TmdbQueryParams = Record<string, string | number | boolean | undefined>;

interface Localizable {
  overview?: string;
  title?: string;
  name?: string;
  tagline?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  translations?: TmdbRawTranslations;
}

const MAX_PAGE = 500;
const PAGE_SIZE = 20;

function clampPage(page?: number): number {
  if (!page || !Number.isFinite(page)) return 1;
  return Math.min(MAX_PAGE, Math.max(1, Math.trunc(page)));
}

@Injectable()
export class TmdbService {
  constructor(private readonly client: TmdbClient) {}

  async popularMovies(input: { page?: number } = {}): Promise<TmdbPage<TmdbTitlePreview>> {
    const page = clampPage(input.page);
    const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>('/movie/popular', {
      page,
      region: this.client.defaultRegion,
    });
    return this.mapPage(raw, 'movie');
  }

  async popularTv(input: { page?: number } = {}): Promise<TmdbPage<TmdbTitlePreview>> {
    const page = clampPage(input.page);
    const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>('/tv/popular', { page });
    return this.mapPage(raw, 'series');
  }

  async trending(input: { window?: 'day' | 'week'; mediaType?: 'all' | 'movie' | 'tv'; page?: number } = {}): Promise<TmdbPage<TmdbTitlePreview>> {
    const page = clampPage(input.page);
    const window = input.window ?? 'week';
    const mediaType = input.mediaType ?? 'all';
    const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>(`/trending/${mediaType}/${window}`, { page });
    if (mediaType === 'movie') return this.mapPage(raw, 'movie');
    if (mediaType === 'tv') return this.mapPage(raw, 'series');
    return this.mapMixedPage(raw);
  }

  async topRatedMovies(input: { page?: number } = {}): Promise<TmdbPage<TmdbTitlePreview>> {
    const page = clampPage(input.page);
    const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>('/movie/top_rated', {
      page,
      region: this.client.defaultRegion,
    });
    return this.mapPage(raw, 'movie');
  }

  async topRatedTv(input: { page?: number } = {}): Promise<TmdbPage<TmdbTitlePreview>> {
    const page = clampPage(input.page);
    const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>('/tv/top_rated', { page });
    return this.mapPage(raw, 'series');
  }

  async upcomingMovies(input: { page?: number } = {}): Promise<TmdbPage<TmdbTitlePreview>> {
    const page = clampPage(input.page);
    const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>('/movie/upcoming', {
      page,
      region: this.client.defaultRegion,
    });
    return this.mapPage(raw, 'movie');
  }

  async discover(input: TmdbDiscoverInput): Promise<TmdbPage<TmdbTitlePreview>> {
    const page = clampPage(input.page);
    const type = input.type ?? 'movie';
    const sort = input.sort ?? 'popular';
    const params: TmdbQueryParams = { page, include_adult: false };
    if (input.genre) params.with_genres = input.genre;
    if (input.minRating) params['vote_average.gte'] = input.minRating;

    if (type === 'movie') {
      params.region = this.client.defaultRegion;
      if (input.year) params.primary_release_year = input.year;
      params.sort_by =
        sort === 'rating'
          ? 'vote_average.desc'
          : sort === 'newest'
            ? 'primary_release_date.desc'
            : sort === 'title'
              ? 'original_title.asc'
              : 'popularity.desc';
      if (sort === 'rating') params['vote_count.gte'] = 200;
      const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>('/discover/movie', params);
      return this.mapPage(raw, 'movie');
    }

    if (input.year) params.first_air_date_year = input.year;
    params.sort_by =
      sort === 'rating'
        ? 'vote_average.desc'
        : sort === 'newest'
          ? 'first_air_date.desc'
          : sort === 'title'
            ? 'name.asc'
            : 'popularity.desc';
    if (sort === 'rating') params['vote_count.gte'] = 100;
    const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>('/discover/tv', params);
    return this.mapPage(raw, 'series');
  }

  async home(): Promise<TmdbHomeSections> {
    const [trending, popularMovies, popularTv, topRatedMovies, topRatedTv, upcomingMovies, movieGenres, tvGenres] =
      await Promise.all([
        this.trending({ window: 'week', mediaType: 'all', page: 1 }),
        this.popularMovies({ page: 1 }),
        this.popularTv({ page: 1 }),
        this.topRatedMovies({ page: 1 }),
        this.topRatedTv({ page: 1 }),
        this.upcomingMovies({ page: 1 }),
        this.genres('movie'),
        this.genres('tv'),
      ]);
    return {
      trending,
      popularMovies,
      popularTv,
      topRatedMovies,
      topRatedTv,
      upcomingMovies,
      genres: { movie: movieGenres, tv: tvGenres },
    };
  }

  async genres(mediaType: 'movie' | 'tv' | 'series' = 'movie'): Promise<TmdbGenre[]> {
    const rawType = mediaType === 'series' ? 'tv' : mediaType;
    // TMDB returns null genre names for `fa-IR`, so request the fallback
    // language to get real names, then translate them in `mapGenreList`.
    const raw = await this.client.get<TmdbRawGenreList>(
      `/genre/${rawType}/list`,
      {},
      { language: this.client.fallbackLanguageCode },
    );
    return mapGenreList(raw.genres ?? []);
  }

  async search(input: { q: string; type?: 'movie' | 'series' | 'multi'; page?: number }): Promise<TmdbPage<TmdbTitlePreview>> {
    const page = clampPage(input.page);
    const type = input.type ?? 'multi';
    if (type === 'movie') {
      const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>('/search/movie', {
        query: input.q,
        page,
        include_adult: false,
      });
      return this.mapPage(raw, 'movie');
    }
    if (type === 'series') {
      const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>('/search/tv', {
        query: input.q,
        page,
        include_adult: false,
      });
      return this.mapPage(raw, 'series');
    }
    const raw = await this.client.get<TmdbRawPage<TmdbRawListItem>>('/search/multi', {
      query: input.q,
      page,
      include_adult: false,
    });
    return this.mapMixedPage(raw);
  }

  async movieDetails(tmdbId: number): Promise<TmdbTitleDetails> {
    const path = `/movie/${tmdbId}`;
    const params: TmdbQueryParams = { append_to_response: 'credits,release_dates,translations,videos' };
    const primary = await this.client.get<TmdbRawMovieDetails>(path, params);
    const localized = await this.localize(path, params, primary, true);
    return mapMovieDetails(localized, null, this.client.imageBase);
  }

  async tvDetails(tmdbId: number): Promise<TmdbTitleDetails> {
    const path = `/tv/${tmdbId}`;
    const params: TmdbQueryParams = {
      append_to_response: 'credits,aggregate_credits,content_ratings,translations,videos',
    };
    const primary = await this.client.get<TmdbRawTvDetails>(path, params);
    const localized = await this.localize(path, params, primary, true);
    return mapTvDetails(localized, null, this.client.imageBase);
  }

  async seasonDetails(tvId: number, seasonNumber: number): Promise<TmdbSeasonDetails> {
    const path = `/tv/${tvId}/season/${seasonNumber}`;
    const params: TmdbQueryParams = { append_to_response: 'credits,translations' };
    const primary = await this.client.get<TmdbRawSeasonDetails>(path, params);
    const localized = await this.localize(path, params, primary, false);
    return mapSeasonDetails(localized, null, this.client.imageBase);
  }

  async episodeDetails(tvId: number, seasonNumber: number, episodeNumber: number): Promise<TmdbEpisodeDetails> {
    const path = `/tv/${tvId}/season/${seasonNumber}/episode/${episodeNumber}`;
    const params: TmdbQueryParams = { append_to_response: 'credits,translations' };
    const primary = await this.client.get<TmdbRawEpisode>(path, params);
    const localized = await this.localize(path, params, primary, false);
    return mapEpisodeDetails(localized, null, this.client.imageBase);
  }

  private mapPage(raw: TmdbRawPage<TmdbRawListItem>, mediaType: TmdbMediaType): TmdbPage<TmdbTitlePreview> {
    return {
      items: (raw.results ?? []).map((item) => mapPreview(item, mediaType, this.client.imageBase)),
      meta: this.mapMeta(raw),
    };
  }

  private mapMixedPage(raw: TmdbRawPage<TmdbRawListItem>): TmdbPage<TmdbTitlePreview> {
    const items: TmdbTitlePreview[] = [];
    for (const item of raw.results ?? []) {
      if (item.media_type === 'movie') items.push(mapPreview(item, 'movie', this.client.imageBase));
      else if (item.media_type === 'tv') items.push(mapPreview(item, 'series', this.client.imageBase));
    }
    return { items, meta: this.mapMeta(raw) };
  }

  private mapMeta(raw: TmdbRawPage<TmdbRawListItem>) {
    const totalPages = Math.min(MAX_PAGE, Math.max(1, raw.total_pages ?? 1));
    return {
      page: raw.page ?? 1,
      pageSize: PAGE_SIZE,
      total: raw.total_results ?? 0,
      totalPages,
    };
  }

  private hasPersianTranslation(raw: Localizable): boolean {
    const list = raw.translations?.translations ?? [];
    return list.some(
      (translation) =>
        translation.iso_639_1 === 'fa' &&
        Boolean(translation.data?.overview || translation.data?.title || translation.data?.name),
    );
  }

  private async localize<T extends Localizable>(
    path: string,
    params: TmdbQueryParams,
    primary: T,
    useTranslationCheck: boolean,
  ): Promise<T> {
    const hasPersian = useTranslationCheck ? this.hasPersianTranslation(primary) : Boolean(primary.overview);
    const missingCore = !primary.overview || !(primary.title ?? primary.name);
    if (hasPersian && !missingCore) return primary;

    try {
      const fallback = await this.client.get<T>(path, params, {
        language: this.client.fallbackLanguageCode,
      });
      if (hasPersian) {
        return {
          ...primary,
          overview: primary.overview || fallback.overview,
          title: primary.title || fallback.title,
          name: primary.name || fallback.name,
          poster_path: primary.poster_path ?? fallback.poster_path,
          backdrop_path: primary.backdrop_path ?? fallback.backdrop_path,
        };
      }
      return {
        ...primary,
        overview: fallback.overview || primary.overview,
        title: fallback.title || primary.title,
        name: fallback.name || primary.name,
        tagline: fallback.tagline || primary.tagline,
        poster_path: primary.poster_path ?? fallback.poster_path,
        backdrop_path: primary.backdrop_path ?? fallback.backdrop_path,
      };
    } catch {
      return primary;
    }
  }
}
