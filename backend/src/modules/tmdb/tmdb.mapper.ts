import type {
  TmdbCastMember,
  TmdbEpisodeDetails,
  TmdbEpisodeSummary,
  TmdbGenre,
  TmdbMediaType,
  TmdbRawContentRatings,
  TmdbRawEpisode,
  TmdbRawListItem,
  TmdbRawMovieDetails,
  TmdbRawReleaseDates,
  TmdbRawSeasonDetails,
  TmdbRawSeasonSummary,
  TmdbRawTvDetails,
  TmdbRawVideos,
  TmdbSeasonDetails,
  TmdbSeasonSummary,
  TmdbTitleDetails,
  TmdbTitlePreview,
  TmdbVideo,
} from './tmdb.types.js';

const COUNTRY_NAMES: Record<string, string> = {
  US: 'آمریکا',
  IR: 'ایران',
  GB: 'بریتانیا',
  FR: 'فرانسه',
  DE: 'آلمان',
  JP: 'ژاپن',
  KR: 'کره جنوبی',
  IN: 'هند',
  CA: 'کانادا',
  AU: 'استرالیا',
  IT: 'ایتالیا',
  ES: 'اسپانیا',
  TR: 'ترکیه',
  CN: 'چین',
  HK: 'هنگ‌کنگ',
};

/**
 * TMDB does not localize genre names for `fa-IR`, so the genre list endpoint
 * returns `name: null`. We translate the stable genre ids ourselves and fall
 * back to the English name supplied by TMDB.
 */
const GENRE_NAMES_FA: Record<number, string> = {
  28: 'اکشن',
  12: 'ماجراجویی',
  16: 'انیمیشن',
  35: 'کمدی',
  80: 'جنایی',
  99: 'مستند',
  18: 'درام',
  10751: 'خانوادگی',
  14: 'فانتزی',
  36: 'تاریخی',
  27: 'ترسناک',
  10402: 'موسیقی',
  9648: 'معمایی',
  10749: 'عاشقانه',
  878: 'علمی‌تخیلی',
  10770: 'فیلم تلویزیونی',
  53: 'دلهره‌آور',
  10752: 'جنگی',
  37: 'وسترن',
  10759: 'اکشن و ماجراجویی',
  10762: 'کودکان',
  10763: 'خبری',
  10764: 'واقع‌نما',
  10765: 'علمی‌تخیلی و فانتزی',
  10766: 'سریال روزانه',
  10767: 'گفت‌وگو',
  10768: 'جنگ و سیاست',
};

export function mapGenreName(id: number, fallback?: string): string {
  return GENRE_NAMES_FA[id] ?? fallback ?? `ژانر ${id}`;
}

export function tmdbImageUrl(imageBaseUrl: string, size: string, path?: string | null): string {
  if (!path) return '';
  const base = imageBaseUrl.replace(/\/+$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}/${size}${clean}`;
}

export function parseTmdbYear(value?: string | null): number | null {
  if (!value) return null;
  const match = /^(\d{4})/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  return year >= 1850 && year <= 2200 ? year : null;
}

export function mapAgeRatingFromMovie(releaseDates?: TmdbRawReleaseDates): string {
  const entries = releaseDates?.results ?? [];
  const preferred =
    entries.find((entry) => entry.iso_3166_1 === 'US') ??
    entries.find((entry) => entry.iso_3166_1 === 'IR') ??
    entries.find((entry) => entry.release_dates?.some((item) => item.certification));
  const certification = preferred?.release_dates?.map((item) => item.certification).find((value) => Boolean(value));
  return mapMovieCertification(certification);
}

export function mapMovieCertification(certification?: string): string {
  switch ((certification ?? '').trim().toUpperCase()) {
    case 'G':
      return 'همه سنین';
    case 'PG':
      return '+7';
    case 'PG-13':
      return '+13';
    case 'R':
    case 'NC-17':
      return '+18';
    default:
      return '+12';
  }
}

export function mapAgeRatingFromTv(contentRatings?: TmdbRawContentRatings): string {
  const entries = contentRatings?.results ?? [];
  const preferred =
    entries.find((entry) => entry.iso_3166_1 === 'US' && entry.rating) ??
    entries.find((entry) => entry.iso_3166_1 === 'IR' && entry.rating) ??
    entries.find((entry) => entry.rating);
  return mapTvCertification(preferred?.rating);
}

export function mapTvCertification(certification?: string): string {
  switch ((certification ?? '').trim().toUpperCase()) {
    case 'TV-Y':
    case 'TV-G':
      return 'همه سنین';
    case 'TV-Y7':
    case 'TV-PG':
      return '+7';
    case 'TV-14':
      return '+15';
    case 'TV-MA':
      return '+18';
    default:
      return '+12';
  }
}

export function mapCountryName(code?: string, fallbackName?: string): string {
  if (code && COUNTRY_NAMES[code]) return COUNTRY_NAMES[code];
  if (fallbackName) return fallbackName;
  return code ?? '';
}

function roundRating(value?: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.round(Math.min(10, Math.max(0, value)) * 10) / 10;
}

function pickTrailer(videos?: TmdbRawVideos): TmdbVideo | null {
  const list = videos?.results ?? [];
  const candidate =
    list.find((video) => video.site === 'YouTube' && video.type === 'Trailer' && video.official && video.key) ??
    list.find((video) => video.site === 'YouTube' && video.type === 'Trailer' && video.key) ??
    list.find((video) => video.site === 'YouTube' && video.key);
  if (!candidate?.key) return null;
  return {
    key: candidate.key,
    site: candidate.site ?? 'YouTube',
    type: candidate.type ?? 'Trailer',
    official: Boolean(candidate.official),
    url: `https://www.youtube.com/watch?v=${candidate.key}`,
  };
}

function mapCast(
  cast:
    | Array<{
        id: number;
        name: string;
        character?: string;
        roles?: Array<{ character?: string }>;
        order?: number;
        profile_path?: string | null;
      }>
    | undefined,
  imageBaseUrl: string,
): TmdbCastMember[] {
  return (cast ?? []).slice(0, 10).map((person, index) => ({
    tmdbId: person.id,
    name: person.name,
    character: person.character ?? person.roles?.[0]?.character ?? '',
    profileUrl: tmdbImageUrl(imageBaseUrl, 'w185', person.profile_path),
    order: person.order ?? index,
  }));
}

function uniqueNames(values: Array<string | undefined>): string[] {
  return [...new Set(values.map((value) => value?.trim()).filter((value): value is string => Boolean(value)))];
}

export function mapPreview(item: TmdbRawListItem, mediaType: TmdbMediaType, imageBaseUrl: string): TmdbTitlePreview {
  const title = item.title ?? item.name ?? '';
  const originalTitle = item.original_title ?? item.original_name ?? title;
  const releaseDate = item.release_date ?? item.first_air_date;
  return {
    tmdbId: item.id,
    mediaType,
    title,
    originalTitle,
    overview: item.overview ?? '',
    posterUrl: tmdbImageUrl(imageBaseUrl, 'w500', item.poster_path),
    backdropUrl: tmdbImageUrl(imageBaseUrl, 'w1280', item.backdrop_path),
    releaseYear: parseTmdbYear(releaseDate),
    rating: roundRating(item.vote_average),
    popularity: item.popularity ?? 0,
    genreIds: item.genre_ids ?? [],
    originalLanguage: item.original_language ?? '',
  };
}

export function mapMovieDetails(
  detail: TmdbRawMovieDetails,
  fallback: TmdbRawMovieDetails | null,
  imageBaseUrl: string,
): TmdbTitleDetails {
  const title = detail.title || fallback?.title || detail.original_title || '';
  const overview = detail.overview || fallback?.overview || '';
  const releaseDate = detail.release_date || fallback?.release_date || null;
  const releaseYear = parseTmdbYear(releaseDate);
  const crew = detail.credits?.crew ?? [];
  return {
    tmdbId: detail.id,
    mediaType: 'movie',
    title,
    originalTitle: detail.original_title || detail.title || '',
    overview,
    tagline: detail.tagline || fallback?.tagline || '',
    posterUrl: tmdbImageUrl(imageBaseUrl, 'w500', detail.poster_path ?? fallback?.poster_path),
    backdropUrl: tmdbImageUrl(imageBaseUrl, 'w1280', detail.backdrop_path ?? fallback?.backdrop_path),
    releaseDate,
    releaseYear,
    runtime: detail.runtime ?? fallback?.runtime ?? null,
    rating: roundRating(detail.vote_average),
    voteCount: detail.vote_count ?? 0,
    popularity: detail.popularity ?? 0,
    ageRating: mapAgeRatingFromMovie(detail.release_dates),
    genres: detail.genres ?? [],
    cast: mapCast(detail.credits?.cast, imageBaseUrl),
    directors: uniqueNames(crew.filter((person) => person.job === 'Director').map((person) => person.name)),
    creators: [],
    productionCompanies: uniqueNames((detail.production_companies ?? []).map((company) => company.name)),
    countries: uniqueNames(
      (detail.production_countries ?? []).map((country) => mapCountryName(country.iso_3166_1, country.name)),
    ),
    languages: uniqueNames(
      (detail.spoken_languages ?? []).map((language) => language.english_name ?? language.name ?? language.iso_639_1),
    ),
    originalLanguage: detail.original_language ?? '',
    status: detail.status ?? '',
    trailer: pickTrailer(detail.videos),
  };
}

function mapSeasonSummary(season: TmdbRawSeasonSummary, imageBaseUrl: string): TmdbSeasonSummary {
  return {
    tmdbId: season.id,
    seasonNumber: season.season_number,
    title: season.name || `فصل ${season.season_number}`,
    overview: season.overview ?? '',
    posterUrl: tmdbImageUrl(imageBaseUrl, 'w500', season.poster_path),
    airDate: season.air_date ?? null,
    episodeCount: season.episode_count ?? 0,
  };
}

export function mapTvDetails(
  detail: TmdbRawTvDetails,
  fallback: TmdbRawTvDetails | null,
  imageBaseUrl: string,
): TmdbTitleDetails {
  const title = detail.name || fallback?.name || detail.original_name || '';
  const overview = detail.overview || fallback?.overview || '';
  const releaseDate = detail.first_air_date || fallback?.first_air_date || null;
  const crew = detail.credits?.crew ?? [];
  const cast = detail.aggregate_credits?.cast ?? detail.credits?.cast ?? [];
  const runtime = detail.episode_run_time?.[0] ?? fallback?.episode_run_time?.[0] ?? null;
  return {
    tmdbId: detail.id,
    mediaType: 'series',
    title,
    originalTitle: detail.original_name || detail.name || '',
    overview,
    tagline: detail.tagline || fallback?.tagline || '',
    posterUrl: tmdbImageUrl(imageBaseUrl, 'w500', detail.poster_path ?? fallback?.poster_path),
    backdropUrl: tmdbImageUrl(imageBaseUrl, 'w1280', detail.backdrop_path ?? fallback?.backdrop_path),
    releaseDate,
    releaseYear: parseTmdbYear(releaseDate),
    runtime,
    rating: roundRating(detail.vote_average),
    voteCount: detail.vote_count ?? 0,
    popularity: detail.popularity ?? 0,
    ageRating: mapAgeRatingFromTv(detail.content_ratings),
    genres: detail.genres ?? [],
    cast: mapCast(cast, imageBaseUrl),
    directors: uniqueNames(crew.filter((person) => person.job === 'Director').map((person) => person.name)),
    creators: uniqueNames((detail.created_by ?? []).map((person) => person.name)),
    productionCompanies: uniqueNames((detail.production_companies ?? []).map((company) => company.name)),
    countries: uniqueNames((detail.origin_country ?? []).map((code) => mapCountryName(code))),
    languages: uniqueNames(
      (detail.spoken_languages ?? []).map((language) => language.english_name ?? language.name ?? language.iso_639_1),
    ),
    originalLanguage: detail.original_language ?? '',
    status: detail.status ?? '',
    trailer: pickTrailer(detail.videos),
    seasons: (detail.seasons ?? []).map((season) => mapSeasonSummary(season, imageBaseUrl)),
  };
}

function mapEpisodeSummary(episode: TmdbRawEpisode, imageBaseUrl: string): TmdbEpisodeSummary {
  return {
    tmdbId: episode.id,
    seasonNumber: episode.season_number,
    episodeNumber: episode.episode_number,
    title: episode.name || `قسمت ${episode.episode_number}`,
    overview: episode.overview ?? '',
    stillUrl: tmdbImageUrl(imageBaseUrl, 'w300', episode.still_path),
    airDate: episode.air_date ?? null,
    runtime: episode.runtime ?? null,
    rating: roundRating(episode.vote_average),
  };
}

export function mapSeasonDetails(
  season: TmdbRawSeasonDetails,
  fallback: TmdbRawSeasonDetails | null,
  imageBaseUrl: string,
): TmdbSeasonDetails {
  return {
    tmdbId: season.id,
    seasonNumber: season.season_number,
    title: season.name || fallback?.name || `فصل ${season.season_number}`,
    overview: season.overview || fallback?.overview || '',
    posterUrl: tmdbImageUrl(imageBaseUrl, 'w500', season.poster_path ?? fallback?.poster_path),
    airDate: season.air_date ?? fallback?.air_date ?? null,
    episodes: (season.episodes ?? []).map((episode) => mapEpisodeSummary(episode, imageBaseUrl)),
  };
}

export function mapEpisodeDetails(
  episode: TmdbRawEpisode,
  fallback: TmdbRawEpisode | null,
  imageBaseUrl: string,
): TmdbEpisodeDetails {
  const summary = mapEpisodeSummary(episode, imageBaseUrl);
  return {
    ...summary,
    title: episode.name || fallback?.name || summary.title,
    overview: episode.overview || fallback?.overview || '',
    crew: uniqueNames((episode.crew ?? []).map((person) => person.name)),
    guestStars: uniqueNames((episode.guest_stars ?? []).map((person) => person.name)),
  };
}

export function mapGenreList(genres: TmdbGenre[]): TmdbGenre[] {
  return genres.map((genre) => ({ id: genre.id, name: mapGenreName(genre.id, genre.name) }));
}
