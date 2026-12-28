import { api } from "@/lib/api/client";
import type {
  TmdbEpisodeDetails,
  TmdbGenre,
  TmdbHomeSections,
  TmdbImportInput,
  TmdbImportResult,
  TmdbPage,
  TmdbSeasonDetails,
  TmdbService,
  TmdbStorefrontImportInput,
  TmdbTitleDetails,
  TmdbTitlePreview,
} from "@/services/interfaces/tmdb-service";

/**
 * Talks to the NestJS TMDB proxy through the same-origin BFF.
 * The browser never sees the TMDB token; every call is authenticated by the backend.
 */
export const apiTmdbService: TmdbService = {
  popularMovies(page = 1) {
    return api.get<TmdbPage<TmdbTitlePreview>>(`/tmdb/movies/popular?page=${page}`);
  },

  popularTv(page = 1) {
    return api.get<TmdbPage<TmdbTitlePreview>>(`/tmdb/tv/popular?page=${page}`);
  },

  trending(input = {}) {
    const params = new URLSearchParams();
    params.set("page", String(input.page ?? 1));
    if (input.window) params.set("window", input.window);
    if (input.mediaType) params.set("mediaType", input.mediaType);
    return api.get<TmdbPage<TmdbTitlePreview>>(`/tmdb/trending?${params.toString()}`);
  },

  home() {
    return api.get<TmdbHomeSections>("/tmdb/home");
  },

  discover(input) {
    const params = new URLSearchParams();
    params.set("page", String(input.page ?? 1));
    if (input.type) params.set("type", input.type);
    if (input.genre) params.set("genre", String(input.genre));
    if (input.year) params.set("year", String(input.year));
    if (input.minRating) params.set("minRating", String(input.minRating));
    if (input.sort) params.set("sort", input.sort);
    return api.get<TmdbPage<TmdbTitlePreview>>(`/tmdb/discover?${params.toString()}`);
  },

  genres(mediaType) {
    return api.get<TmdbGenre[]>(`/tmdb/genres?mediaType=${encodeURIComponent(mediaType)}`);
  },

  search(input) {
    const params = new URLSearchParams();
    params.set("q", input.q);
    params.set("page", String(input.page ?? 1));
    if (input.type) params.set("type", input.type);
    return api.get<TmdbPage<TmdbTitlePreview>>(`/tmdb/search?${params.toString()}`);
  },

  movieDetails(id) {
    return api.get<TmdbTitleDetails>(`/tmdb/movies/${id}`);
  },

  tvDetails(id) {
    return api.get<TmdbTitleDetails>(`/tmdb/tv/${id}`);
  },

  seasonDetails(tvId, seasonNumber) {
    return api.get<TmdbSeasonDetails>(`/tmdb/tv/${tvId}/seasons/${seasonNumber}`);
  },

  episodeDetails(tvId, seasonNumber, episodeNumber) {
    return api.get<TmdbEpisodeDetails>(
      `/tmdb/tv/${tvId}/seasons/${seasonNumber}/episodes/${episodeNumber}`,
    );
  },

  importTitle(input: TmdbImportInput) {
    return api.post<TmdbImportResult>("/admin/tmdb/import", input);
  },

  importToLibrary(input: TmdbStorefrontImportInput) {
    return api.post<TmdbImportResult>("/tmdb/import", input);
  },
};
