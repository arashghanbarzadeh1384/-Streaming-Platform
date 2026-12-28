export type TmdbMediaType = 'movie' | 'series';
export type TmdbRawMediaType = 'movie' | 'tv';

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface TmdbRawListItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  genre_ids?: number[];
  original_language?: string;
}

export interface TmdbRawPage<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface TmdbRawGenreList {
  genres: TmdbGenre[];
}

export interface TmdbRawPerson {
  id: number;
  name: string;
  character?: string;
  roles?: Array<{ character?: string }>;
  job?: string;
  order?: number;
  profile_path?: string | null;
}

export interface TmdbRawCredits {
  cast?: TmdbRawPerson[];
  crew?: TmdbRawPerson[];
}

export interface TmdbRawTranslationData {
  title?: string;
  name?: string;
  overview?: string;
}

export interface TmdbRawTranslation {
  iso_639_1: string;
  iso_3166_1: string;
  name?: string;
  english_name?: string;
  data?: TmdbRawTranslationData;
}

export interface TmdbRawTranslations {
  translations?: TmdbRawTranslation[];
}

export interface TmdbRawReleaseDateEntry {
  certification?: string;
  release_type?: number;
}

export interface TmdbRawReleaseDatesByCountry {
  iso_3166_1: string;
  release_dates?: TmdbRawReleaseDateEntry[];
}

export interface TmdbRawReleaseDates {
  results?: TmdbRawReleaseDatesByCountry[];
}

export interface TmdbRawContentRating {
  iso_3166_1: string;
  rating?: string;
}

export interface TmdbRawContentRatings {
  results?: TmdbRawContentRating[];
}

export interface TmdbRawVideo {
  key?: string;
  site?: string;
  type?: string;
  official?: boolean;
}

export interface TmdbRawVideos {
  results?: TmdbRawVideo[];
}

export interface TmdbRawCompany {
  name?: string;
}

export interface TmdbRawCountry {
  iso_3166_1?: string;
  name?: string;
}

export interface TmdbRawSpokenLanguage {
  iso_639_1?: string;
  english_name?: string;
  name?: string;
}

export interface TmdbRawSeasonSummary {
  id: number;
  season_number: number;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  air_date?: string;
  episode_count?: number;
}

export interface TmdbRawMovieDetails extends TmdbRawListItem {
  title: string;
  original_title: string;
  runtime?: number | null;
  genres?: TmdbGenre[];
  credits?: TmdbRawCredits;
  release_dates?: TmdbRawReleaseDates;
  translations?: TmdbRawTranslations;
  videos?: TmdbRawVideos;
  production_companies?: TmdbRawCompany[];
  production_countries?: TmdbRawCountry[];
  spoken_languages?: TmdbRawSpokenLanguage[];
  status?: string;
  tagline?: string;
}

export interface TmdbRawTvDetails extends TmdbRawListItem {
  name: string;
  original_name: string;
  episode_run_time?: number[];
  genres?: TmdbGenre[];
  created_by?: Array<{ id: number; name: string }>;
  credits?: TmdbRawCredits;
  aggregate_credits?: TmdbRawCredits;
  content_ratings?: TmdbRawContentRatings;
  translations?: TmdbRawTranslations;
  videos?: TmdbRawVideos;
  seasons?: TmdbRawSeasonSummary[];
  production_companies?: TmdbRawCompany[];
  origin_country?: string[];
  spoken_languages?: TmdbRawSpokenLanguage[];
  status?: string;
  tagline?: string;
}

export interface TmdbRawEpisode {
  id: number;
  episode_number: number;
  season_number: number;
  name?: string;
  overview?: string;
  still_path?: string | null;
  air_date?: string;
  runtime?: number | null;
  vote_average?: number;
  crew?: TmdbRawPerson[];
  guest_stars?: TmdbRawPerson[];
}

export interface TmdbRawSeasonDetails {
  id: number;
  season_number: number;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  air_date?: string;
  episodes?: TmdbRawEpisode[];
  credits?: TmdbRawCredits;
  translations?: TmdbRawTranslations;
}

export interface TmdbTitlePreview {
  tmdbId: number;
  mediaType: TmdbMediaType;
  title: string;
  originalTitle: string;
  overview: string;
  posterUrl: string;
  backdropUrl: string;
  releaseYear: number | null;
  rating: number;
  popularity: number;
  genreIds: number[];
  originalLanguage: string;
}

export interface TmdbPageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface TmdbPage<T> {
  items: T[];
  meta: TmdbPageMeta;
}

export interface TmdbCastMember {
  tmdbId: number;
  name: string;
  character: string;
  profileUrl: string;
  order: number;
}

export interface TmdbVideo {
  key: string;
  site: string;
  type: string;
  official: boolean;
  url: string;
}

export interface TmdbSeasonSummary {
  tmdbId: number;
  seasonNumber: number;
  title: string;
  overview: string;
  posterUrl: string;
  airDate: string | null;
  episodeCount: number;
}

export interface TmdbTitleDetails {
  tmdbId: number;
  mediaType: TmdbMediaType;
  title: string;
  originalTitle: string;
  overview: string;
  tagline: string;
  posterUrl: string;
  backdropUrl: string;
  releaseDate: string | null;
  releaseYear: number | null;
  runtime: number | null;
  rating: number;
  voteCount: number;
  popularity: number;
  ageRating: string;
  genres: TmdbGenre[];
  cast: TmdbCastMember[];
  directors: string[];
  creators: string[];
  productionCompanies: string[];
  countries: string[];
  languages: string[];
  originalLanguage: string;
  status: string;
  trailer: TmdbVideo | null;
  seasons?: TmdbSeasonSummary[];
}

export interface TmdbEpisodeSummary {
  tmdbId: number;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  overview: string;
  stillUrl: string;
  airDate: string | null;
  runtime: number | null;
  rating: number;
}

export interface TmdbSeasonDetails {
  tmdbId: number;
  seasonNumber: number;
  title: string;
  overview: string;
  posterUrl: string;
  airDate: string | null;
  episodes: TmdbEpisodeSummary[];
}

export interface TmdbEpisodeDetails extends TmdbEpisodeSummary {
  crew: string[];
  guestStars: string[];
}

export interface TmdbHomeSections {
  trending: TmdbPage<TmdbTitlePreview>;
  popularMovies: TmdbPage<TmdbTitlePreview>;
  popularTv: TmdbPage<TmdbTitlePreview>;
  topRatedMovies: TmdbPage<TmdbTitlePreview>;
  topRatedTv: TmdbPage<TmdbTitlePreview>;
  upcomingMovies: TmdbPage<TmdbTitlePreview>;
  genres: { movie: TmdbGenre[]; tv: TmdbGenre[] };
}
