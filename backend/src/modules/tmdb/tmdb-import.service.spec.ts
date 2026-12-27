import type { PrismaService } from '../../database/prisma.service.js';
import { TmdbImportService } from './tmdb-import.service.js';
import type { TmdbService } from './tmdb.service.js';
import type { TmdbSeasonDetails, TmdbTitleDetails } from './tmdb.types.js';

const movieDetails: TmdbTitleDetails = {
  tmdbId: 550,
  mediaType: 'movie',
  title: 'باشگاه مشت‌زنی',
  originalTitle: 'Fight Club',
  overview: 'خلاصه داستان فیلم',
  tagline: '',
  posterUrl: 'https://image.tmdb.org/t/p/w500/poster.jpg',
  backdropUrl: 'https://image.tmdb.org/t/p/w1280/backdrop.jpg',
  releaseDate: '1999-10-15',
  releaseYear: 1999,
  runtime: 139,
  rating: 8.4,
  voteCount: 100,
  popularity: 50,
  ageRating: '+18',
  genres: [{ id: 18, name: 'درام' }],
  cast: [{ tmdbId: 1, name: 'Brad Pitt', character: 'Tyler', profileUrl: '', order: 0 }],
  directors: ['David Fincher'],
  creators: [],
  productionCompanies: ['Fox 2000 Pictures'],
  countries: ['آمریکا'],
  languages: ['English'],
  originalLanguage: 'en',
  status: 'Released',
  trailer: null,
};

const seriesDetails: TmdbTitleDetails = {
  ...movieDetails,
  tmdbId: 1396,
  mediaType: 'series',
  title: 'Breaking Bad',
  originalTitle: 'Breaking Bad',
  runtime: 45,
  creators: ['Vince Gilligan'],
  seasons: [
    { tmdbId: 10, seasonNumber: 1, title: 'فصل ۱', overview: '', posterUrl: '', airDate: '2008-01-20', episodeCount: 1 },
    { tmdbId: 11, seasonNumber: 0, title: 'ویژه‌ها', overview: '', posterUrl: '', airDate: '2009-01-01', episodeCount: 1 },
  ],
};

const seasonOne: TmdbSeasonDetails = {
  tmdbId: 10,
  seasonNumber: 1,
  title: 'فصل ۱',
  overview: '',
  posterUrl: '',
  airDate: '2008-01-20',
  episodes: [
    {
      tmdbId: 100,
      seasonNumber: 1,
      episodeNumber: 1,
      title: 'Pilot',
      overview: 'قسمت اول',
      stillUrl: 'https://image.tmdb.org/t/p/w300/still.jpg',
      airDate: '2008-01-20',
      runtime: 58,
      rating: 8.2,
    },
  ],
};

const seasonZero: TmdbSeasonDetails = {
  ...seasonOne,
  tmdbId: 11,
  seasonNumber: 0,
  title: 'ویژه‌ها',
  episodes: [{ ...seasonOne.episodes[0], tmdbId: 101, seasonNumber: 0, episodeNumber: 1, title: 'Special' }],
};

function createHarness(options: {
  details: TmdbTitleDetails;
  existing?: { id: string; status: string; publishedAt: Date | null } | null;
}) {
  const tx = {
    title: {
      findUnique: vi.fn().mockResolvedValue(options.existing ?? null),
      create: vi.fn().mockResolvedValue({ id: 'title-new' }),
      update: vi.fn().mockResolvedValue({}),
    },
    genre: {
      findUnique: vi.fn().mockResolvedValue(null),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'genre-1' }),
    },
    titleGenre: {
      deleteMany: vi.fn().mockResolvedValue({}),
      createMany: vi.fn().mockResolvedValue({}),
    },
    person: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'person-1' }),
    },
    titleCredit: {
      deleteMany: vi.fn().mockResolvedValue({}),
      create: vi.fn().mockResolvedValue({}),
    },
    titleTranslation: { upsert: vi.fn().mockResolvedValue({}) },
    movie: { upsert: vi.fn().mockResolvedValue({}) },
    series: { upsert: vi.fn().mockResolvedValue({ id: 'series-1' }) },
    season: { upsert: vi.fn().mockResolvedValue({ id: 'season-1' }) },
    episode: { upsert: vi.fn().mockResolvedValue({}) },
  };
  const prisma = {
    $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
  };
  const tmdb = {
    movieDetails: vi.fn().mockResolvedValue(options.details),
    tvDetails: vi.fn().mockResolvedValue(options.details),
    seasonDetails: vi.fn(async (_id: number, seasonNumber: number) =>
      seasonNumber === 0 ? seasonZero : seasonOne,
    ),
  };
  const service = new TmdbImportService(
    prisma as unknown as PrismaService,
    tmdb as unknown as TmdbService,
  );
  return { service, prisma, tx, tmdb };
}

describe('TmdbImportService', () => {
  it('imports a new movie with deterministic slug and draft status', async () => {
    const { service, tx } = createHarness({ details: movieDetails });

    const result = await service.importTitle({ mediaType: 'movie', tmdbId: 550, publish: false, includeSpecials: false });

    expect(result).toEqual({
      created: true,
      titleId: 'title-new',
      slug: 'tmdb-movie-550',
      seasonsImported: 0,
      episodesImported: 0,
    });
    expect(tx.title.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          slug: 'tmdb-movie-550',
          type: 'MOVIE',
          status: 'DRAFT',
          trailerUrl: null,
        }),
      }),
    );
    expect(tx.movie.upsert).toHaveBeenCalledWith({
      where: { titleId: 'title-new' },
      create: { titleId: 'title-new', runtime: 139 },
      update: { runtime: 139 },
    });
    expect(tx.titleGenre.createMany).toHaveBeenCalled();
    expect(tx.titleTranslation.upsert).toHaveBeenCalledTimes(2);
  });

  it('updates an existing title without forcing draft status when publish is false', async () => {
    const { service, tx } = createHarness({
      details: movieDetails,
      existing: { id: 'title-existing', status: 'PUBLISHED', publishedAt: new Date('2024-01-01') },
    });

    const result = await service.importTitle({ mediaType: 'movie', tmdbId: 550, publish: false, includeSpecials: false });

    expect(result.created).toBe(false);
    const updateCall = tx.title.update.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect(updateCall.data.deletedAt).toBeNull();
    expect(updateCall.data).not.toHaveProperty('status');
  });

  it('publishes an existing title when publish is true', async () => {
    const { service, tx } = createHarness({
      details: movieDetails,
      existing: { id: 'title-existing', status: 'DRAFT', publishedAt: null },
    });

    await service.importTitle({ mediaType: 'movie', tmdbId: 550, publish: true, includeSpecials: false });

    const updateCall = tx.title.update.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect(updateCall.data.status).toBe('PUBLISHED');
    expect(updateCall.data.publishedAt).toBeInstanceOf(Date);
  });

  it('imports regular seasons and episodes for a series, skipping specials by default', async () => {
    const { service, tx, tmdb } = createHarness({ details: seriesDetails });

    const result = await service.importTitle({ mediaType: 'series', tmdbId: 1396, publish: false, includeSpecials: false });

    expect(tmdb.seasonDetails).toHaveBeenCalledTimes(1);
    expect(tmdb.seasonDetails).toHaveBeenCalledWith(1396, 1);
    expect(result.seasonsImported).toBe(1);
    expect(result.episodesImported).toBe(1);
    expect(tx.series.upsert).toHaveBeenCalledWith({
      where: { titleId: 'title-new' },
      create: { titleId: 'title-new' },
      update: {},
    });
    const episodeCreate = tx.episode.upsert.mock.calls[0]?.[0] as {
      create: Record<string, unknown>;
      update: Record<string, unknown>;
    };
    expect(episodeCreate.create.sourceUrl).toBeNull();
    expect(episodeCreate.update).not.toHaveProperty('sourceUrl');
  });

  it('includes specials only when explicitly requested', async () => {
    const { service, tmdb } = createHarness({ details: seriesDetails });
    await service.importTitle({ mediaType: 'series', tmdbId: 1396, publish: false, includeSpecials: true });
    expect(tmdb.seasonDetails).toHaveBeenCalledTimes(2);
    expect(tmdb.seasonDetails).toHaveBeenCalledWith(1396, 0);
  });

  it('imports only the explicitly selected seasons', async () => {
    const { service, tmdb } = createHarness({ details: seriesDetails });
    await service.importTitle({
      mediaType: 'series',
      tmdbId: 1396,
      publish: false,
      seasons: [0],
      includeSpecials: false,
    });
    expect(tmdb.seasonDetails).toHaveBeenCalledTimes(1);
    expect(tmdb.seasonDetails).toHaveBeenCalledWith(1396, 0);
  });
});
