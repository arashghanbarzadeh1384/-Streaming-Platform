import {
  mapAgeRatingFromMovie,
  mapAgeRatingFromTv,
  mapMovieCertification,
  mapMovieDetails,
  mapPreview,
  mapSeasonDetails,
  mapTvCertification,
  mapTvDetails,
  parseTmdbYear,
  tmdbImageUrl,
} from './tmdb.mapper.js';
import type { TmdbRawMovieDetails, TmdbRawSeasonDetails, TmdbRawTvDetails } from './tmdb.types.js';

const IMAGE_BASE = 'https://image.tmdb.org/t/p';

describe('tmdb mapper helpers', () => {
  it('builds image URLs and ignores empty paths', () => {
    expect(tmdbImageUrl(IMAGE_BASE, 'w500', '/poster.jpg')).toBe('https://image.tmdb.org/t/p/w500/poster.jpg');
    expect(tmdbImageUrl(IMAGE_BASE, 'w500', null)).toBe('');
  });

  it('parses release years safely', () => {
    expect(parseTmdbYear('2024-05-01')).toBe(2024);
    expect(parseTmdbYear('')).toBeNull();
    expect(parseTmdbYear('invalid')).toBeNull();
  });

  it('maps age certifications to Pardeh labels', () => {
    expect(mapMovieCertification('PG-13')).toBe('+13');
    expect(mapMovieCertification('R')).toBe('+18');
    expect(mapMovieCertification('G')).toBe('همه سنین');
    expect(mapMovieCertification(undefined)).toBe('+12');
    expect(mapTvCertification('TV-MA')).toBe('+18');
    expect(mapTvCertification('TV-PG')).toBe('+7');
    expect(mapTvCertification('unknown')).toBe('+12');
    expect(
      mapAgeRatingFromMovie({
        results: [{ iso_3166_1: 'US', release_dates: [{ certification: 'PG-13' }] }],
      }),
    ).toBe('+13');
    expect(
      mapAgeRatingFromTv({
        results: [{ iso_3166_1: 'US', rating: 'TV-14' }],
      }),
    ).toBe('+15');
  });
});

describe('tmdb preview mapper', () => {
  it('maps a movie list item with full image URLs', () => {
    const preview = mapPreview(
      {
        id: 550,
        title: 'Fight Club',
        original_title: 'Fight Club',
        overview: 'A ticking-time-bomb insomniac.',
        poster_path: '/poster.jpg',
        backdrop_path: '/backdrop.jpg',
        release_date: '1999-10-15',
        vote_average: 8.438,
        popularity: 123.4,
        genre_ids: [18, 53],
        original_language: 'en',
      },
      'movie',
      IMAGE_BASE,
    );
    expect(preview).toMatchObject({
      tmdbId: 550,
      mediaType: 'movie',
      title: 'Fight Club',
      releaseYear: 1999,
      rating: 8.4,
      posterUrl: 'https://image.tmdb.org/t/p/w500/poster.jpg',
      backdropUrl: 'https://image.tmdb.org/t/p/w1280/backdrop.jpg',
    });
  });
});

describe('tmdb detail mappers', () => {
  it('maps movie details including cast, director and trailer', () => {
    const raw: TmdbRawMovieDetails = {
      id: 550,
      title: 'باشگاه مشت‌زنی',
      original_title: 'Fight Club',
      overview: 'خلاصه فارسی',
      tagline: 'شعار',
      poster_path: '/poster.jpg',
      backdrop_path: '/backdrop.jpg',
      release_date: '1999-10-15',
      runtime: 139,
      vote_average: 8.4,
      vote_count: 30000,
      popularity: 100,
      original_language: 'en',
      genres: [{ id: 18, name: 'درام' }],
      credits: {
        cast: [{ id: 1, name: 'Brad Pitt', character: 'Tyler', order: 0, profile_path: '/brad.jpg' }],
        crew: [{ id: 2, name: 'David Fincher', job: 'Director' }],
      },
      release_dates: { results: [{ iso_3166_1: 'US', release_dates: [{ certification: 'R' }] }] },
      videos: { results: [{ key: 'abc123', site: 'YouTube', type: 'Trailer', official: true }] },
      production_companies: [{ name: 'Fox 2000 Pictures' }],
      production_countries: [{ iso_3166_1: 'US', name: 'United States' }],
      spoken_languages: [{ iso_639_1: 'en', english_name: 'English' }],
      status: 'Released',
    };
    const details = mapMovieDetails(raw, null, IMAGE_BASE);
    expect(details).toMatchObject({
      mediaType: 'movie',
      title: 'باشگاه مشت‌زنی',
      runtime: 139,
      ageRating: '+18',
      directors: ['David Fincher'],
      countries: ['آمریکا'],
      languages: ['English'],
      trailer: { key: 'abc123', url: 'https://www.youtube.com/watch?v=abc123' },
    });
    expect(details.cast[0]).toMatchObject({ name: 'Brad Pitt', character: 'Tyler' });
  });

  it('maps series details, creators and seasons', () => {
    const raw: TmdbRawTvDetails = {
      id: 1396,
      name: 'Breaking Bad',
      original_name: 'Breaking Bad',
      overview: 'A chemistry teacher.',
      first_air_date: '2008-01-20',
      episode_run_time: [45],
      vote_average: 8.9,
      popularity: 200,
      original_language: 'en',
      genres: [{ id: 18, name: 'Drama' }],
      created_by: [{ id: 3, name: 'Vince Gilligan' }],
      credits: {
        cast: [{ id: 4, name: 'Bryan Cranston', character: 'Walter White', order: 0 }],
        crew: [],
      },
      content_ratings: { results: [{ iso_3166_1: 'US', rating: 'TV-MA' }] },
      seasons: [{ id: 10, season_number: 1, name: 'Season 1', poster_path: '/s1.jpg', air_date: '2008-01-20', episode_count: 7 }],
      origin_country: ['US'],
      spoken_languages: [{ iso_639_1: 'en', english_name: 'English' }],
    };
    const details = mapTvDetails(raw, null, IMAGE_BASE);
    expect(details).toMatchObject({
      mediaType: 'series',
      title: 'Breaking Bad',
      runtime: 45,
      ageRating: '+18',
      creators: ['Vince Gilligan'],
      releaseYear: 2008,
    });
    expect(details.seasons?.[0]).toMatchObject({ seasonNumber: 1, episodeCount: 7 });
  });

  it('maps season details and episodes', () => {
    const raw: TmdbRawSeasonDetails = {
      id: 10,
      season_number: 1,
      name: 'فصل ۱',
      overview: 'خلاصه فصل',
      poster_path: '/s1.jpg',
      air_date: '2008-01-20',
      episodes: [
        {
          id: 100,
          episode_number: 1,
          season_number: 1,
          name: 'Pilot',
          overview: 'قسمت اول',
          still_path: '/still.jpg',
          air_date: '2008-01-20',
          runtime: 58,
          vote_average: 8.2,
        },
      ],
    };
    const season = mapSeasonDetails(raw, null, IMAGE_BASE);
    expect(season.episodes[0]).toMatchObject({
      episodeNumber: 1,
      title: 'Pilot',
      stillUrl: 'https://image.tmdb.org/t/p/w300/still.jpg',
      runtime: 58,
    });
  });
});
