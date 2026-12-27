import type { TmdbClient } from './tmdb.client.js';
import { TmdbService } from './tmdb.service.js';
import type { TmdbRawMovieDetails } from './tmdb.types.js';

const IMAGE_BASE = 'https://image.tmdb.org/t/p';

function createService(handler: (path: string, params: Record<string, unknown>, options?: { language?: string }) => unknown) {
  const client = {
    imageBase: IMAGE_BASE,
    defaultRegion: 'IR',
    defaultLanguage: 'fa-IR',
    fallbackLanguageCode: 'en-US',
    get: vi.fn(async (path: string, params: Record<string, unknown>, options?: { language?: string }) => handler(path, params, options)),
  };
  const service = new TmdbService(client as unknown as TmdbClient);
  return { service, client };
}

describe('TmdbService', () => {
  it('maps popular movies and clamps the page to TMDB limits', async () => {
    const { service, client } = createService(() => ({
      page: 500,
      total_pages: 700,
      total_results: 14000,
      results: [{ id: 1, title: 'Movie', poster_path: '/p.jpg', release_date: '2024-01-01', vote_average: 7.5 }],
    }));

    const result = await service.popularMovies({ page: 999 });

    expect(client.get).toHaveBeenCalledWith('/movie/popular', { page: 500, region: 'IR' });
    expect(result.items[0]).toMatchObject({ tmdbId: 1, mediaType: 'movie', title: 'Movie', releaseYear: 2024 });
    expect(result.meta).toEqual({ page: 500, pageSize: 20, total: 14000, totalPages: 500 });
  });

  it('routes search by type and filters mixed results', async () => {
    const { service, client } = createService((path) => {
      if (path === '/search/multi') {
        return {
          page: 1,
          total_pages: 1,
          total_results: 3,
          results: [
            { id: 1, media_type: 'movie', title: 'Movie' },
            { id: 2, media_type: 'tv', name: 'Series' },
            { id: 3, media_type: 'person', name: 'Actor' },
          ],
        };
      }
      return { page: 1, total_pages: 1, total_results: 1, results: [{ id: 9, title: 'Only Movie' }] };
    });

    const mixed = await service.search({ q: 'test', type: 'multi' });
    expect(mixed.items.map((item) => item.mediaType)).toEqual(['movie', 'series']);

    await service.search({ q: 'test', type: 'movie' });
    expect(client.get).toHaveBeenLastCalledWith('/search/movie', { query: 'test', page: 1, include_adult: false });
  });

  it('filters trending mixed results to movies and series', async () => {
    const { service } = createService(() => ({
      page: 1,
      total_pages: 1,
      total_results: 2,
      results: [
        { id: 1, media_type: 'movie', title: 'Movie' },
        { id: 2, media_type: 'tv', name: 'Series' },
      ],
    }));
    const result = await service.trending({ window: 'day', mediaType: 'all' });
    expect(result.items).toHaveLength(2);
  });

  it('maps series genre requests to the TV endpoint', async () => {
    const { service, client } = createService(() => ({ genres: [{ id: 18, name: 'Drama' }] }));
    const genres = await service.genres('series');
    expect(client.get).toHaveBeenCalledWith('/genre/tv/list');
    expect(genres).toEqual([{ id: 18, name: 'Drama' }]);
  });

  it('falls back to English when no Persian translation exists', async () => {
    const { service, client } = createService((_path, _params, options) => {
      if (options?.language === 'en-US') {
        return {
          id: 550,
          title: 'Fight Club',
          original_title: 'Fight Club',
          overview: 'English overview',
          translations: { translations: [] },
        } satisfies Partial<TmdbRawMovieDetails>;
      }
      return {
        id: 550,
        title: 'ファイト・クラブ',
        original_title: 'Fight Club',
        overview: '日本語',
        translations: { translations: [] },
      } satisfies Partial<TmdbRawMovieDetails>;
    });

    const details = await service.movieDetails(550);
    expect(client.get).toHaveBeenCalledTimes(2);
    expect(details.title).toBe('Fight Club');
    expect(details.overview).toBe('English overview');
  });

  it('keeps Persian data and skips the fallback request when a Persian translation exists', async () => {
    const { service, client } = createService(() => ({
      id: 550,
      title: 'باشگاه مشت‌زنی',
      original_title: 'Fight Club',
      overview: 'خلاصه فارسی',
      translations: {
        translations: [{ iso_639_1: 'fa', iso_3166_1: 'IR', data: { title: 'باشگاه مشت‌زنی', overview: 'خلاصه فارسی' } }],
      },
    }));

    const details = await service.movieDetails(550);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(details.title).toBe('باشگاه مشت‌زنی');
  });

  it('falls back for season details with an empty overview', async () => {
    const { service, client } = createService((_path, _params, options) => {
      if (options?.language === 'en-US') {
        return { id: 10, season_number: 1, name: 'Season 1', overview: 'English season overview', episodes: [] };
      }
      return { id: 10, season_number: 1, name: 'Season 1', overview: '', episodes: [] };
    });

    const season = await service.seasonDetails(1396, 1);
    expect(client.get).toHaveBeenCalledTimes(2);
    expect(season.overview).toBe('English season overview');
  });
});
