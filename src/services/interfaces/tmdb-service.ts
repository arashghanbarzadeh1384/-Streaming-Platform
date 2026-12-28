export type TmdbMediaType = "movie" | "series";

export interface TmdbGenre {
  id: number;
  name: string;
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

export interface TmdbImportInput {
  mediaType: TmdbMediaType;
  tmdbId: number;
  publish?: boolean;
  seasons?: number[];
  includeSpecials?: boolean;
}

export interface TmdbImportResult {
  created: boolean;
  titleId: string;
  slug: string;
  seasonsImported: number;
  episodesImported: number;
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

export interface TmdbDiscoverInput {
  type?: TmdbMediaType;
  genre?: number;
  year?: number;
  minRating?: number;
  sort?: "popular" | "rating" | "newest" | "title";
  page?: number;
}

export interface TmdbStorefrontImportInput {
  mediaType: TmdbMediaType;
  tmdbId: number;
  seasons?: number[];
  includeSpecials?: boolean;
}

export interface TmdbService {
  popularMovies(page?: number): Promise<TmdbPage<TmdbTitlePreview>>;
  popularTv(page?: number): Promise<TmdbPage<TmdbTitlePreview>>;
  trending(input?: {
    window?: "day" | "week";
    mediaType?: "all" | "movie" | "tv";
    page?: number;
  }): Promise<TmdbPage<TmdbTitlePreview>>;
  home(): Promise<TmdbHomeSections>;
  discover(input: TmdbDiscoverInput): Promise<TmdbPage<TmdbTitlePreview>>;
  genres(mediaType: "movie" | "tv" | "series"): Promise<TmdbGenre[]>;
  search(input: {
    q: string;
    type?: "movie" | "series" | "multi";
    page?: number;
  }): Promise<TmdbPage<TmdbTitlePreview>>;
  movieDetails(id: number): Promise<TmdbTitleDetails>;
  tvDetails(id: number): Promise<TmdbTitleDetails>;
  seasonDetails(tvId: number, seasonNumber: number): Promise<TmdbSeasonDetails>;
  episodeDetails(tvId: number, seasonNumber: number, episodeNumber: number): Promise<TmdbEpisodeDetails>;
  importTitle(input: TmdbImportInput): Promise<TmdbImportResult>;
  importToLibrary(input: TmdbStorefrontImportInput): Promise<TmdbImportResult>;
}
