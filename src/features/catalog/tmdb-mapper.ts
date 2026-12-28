import type {
  TmdbSeasonDetails,
  TmdbTitleDetails,
  TmdbTitlePreview,
} from "@/services/interfaces/tmdb-service";
import type { Genre, Season, Title } from "@/types";

const FALLBACK_POSTER = "/images/posters/poster-01.svg";
const FALLBACK_BACKDROP = "/images/backdrops/backdrop-01.svg";

/**
 * TMDB genre ids are stable across the API. We keep a small Persian name map so
 * live TMDB cards can render genre badges without importing every TMDB genre
 * into the local database.
 */
const TMDB_GENRE_NAMES: Record<number, string> = {
  28: "اکشن",
  12: "ماجراجویی",
  16: "انیمیشن",
  35: "کمدی",
  80: "جنایی",
  99: "مستند",
  18: "درام",
  10751: "خانوادگی",
  14: "فانتزی",
  36: "تاریخی",
  27: "ترسناک",
  10402: "موسیقی",
  9648: "معمایی",
  10749: "عاشقانه",
  878: "علمی‌تخیلی",
  10770: "فیلم تلویزیونی",
  53: "دلهره‌آور",
  10752: "جنگی",
  37: "وسترن",
  10759: "اکشن و ماجراجویی",
  10762: "کودکان",
  10763: "خبری",
  10764: "واقع‌نما",
  10765: "علمی‌تخیلی و فانتزی",
  10766: "سریال روزانه",
  10767: "گفت‌وگو",
  10768: "جنگ و سیاست",
};

export function tmdbGenreKey(id: number): string {
  return `tmdb-genre-${id}`;
}

export function tmdbGenreName(id: number): string {
  return TMDB_GENRE_NAMES[id] ?? `ژانر ${id}`;
}

export function tmdbSlug(mediaType: "movie" | "series", tmdbId: number): string {
  return `tmdb-${mediaType === "movie" ? "movie" : "tv"}-${tmdbId}`;
}

export function parseTmdbSlug(slug: string): { mediaType: "movie" | "series"; tmdbId: number } | null {
  const match = /^tmdb-(movie|tv)-(\d+)$/.exec(slug);
  if (!match) return null;
  return {
    mediaType: match[1] === "movie" ? "movie" : "series",
    tmdbId: Number(match[2]),
  };
}

export function isTmdbSlug(slug: string): boolean {
  return parseTmdbSlug(slug) !== null;
}

function truncate(value: string, max: number): string {
  const clean = value.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function yearFromDate(value: string | null | undefined, fallback: number): number {
  const match = value ? /^(\d{4})/.exec(value) : null;
  return match ? Number(match[1]) : fallback;
}

function baseTitle(mediaType: "movie" | "series", tmdbId: number): Pick<Title, "id" | "slug" | "type" | "status"> {
  const slug = tmdbSlug(mediaType, tmdbId);
  return { id: slug, slug, type: mediaType, status: "published" };
}

/**
 * Maps a lightweight TMDB list item to the storefront `Title` shape so existing
 * cards, carousels and grids can render live data without any changes.
 */
export function mapTmdbPreview(preview: TmdbTitlePreview): Title {
  const year = preview.releaseYear ?? new Date().getFullYear();
  const description = preview.overview.trim() || `${preview.title} — اطلاعات این عنوان از TMDB دریافت شده است.`;
  const shortDescription = truncate(description, 220);
  return {
    ...baseTitle(preview.mediaType, preview.tmdbId),
    title: preview.title,
    originalTitle: preview.originalTitle || preview.title,
    description,
    shortDescription,
    poster: preview.posterUrl || FALLBACK_POSTER,
    backdrop: preview.backdropUrl || preview.posterUrl || FALLBACK_BACKDROP,
    trailerUrl: "",
    releaseDate: `${year}-01-01`,
    releaseYear: year,
    runtime: 0,
    ageRating: "",
    rating: preview.rating,
    genres: preview.genreIds.map(tmdbGenreKey),
    categories: [],
    cast: [],
    director: "",
    creators: [],
    productionCompany: "",
    country: "",
    languages: preview.originalLanguage ? [preview.originalLanguage.toUpperCase()] : [],
    subtitles: [],
    quality: "",
    featured: false,
    exclusive: false,
    trendingScore: preview.popularity,
    popularity: preview.popularity,
    views: 0,
    watchHours: 0,
    createdAt: new Date().toISOString(),
    seoTitle: `${preview.title} | پرده`,
    seoDescription: shortDescription,
  };
}

export function mapTmdbSeasonDetails(
  details: TmdbSeasonDetails,
  tvId: number,
  fallbackBackdrop: string,
): Season {
  const year = yearFromDate(details.airDate, new Date().getFullYear());
  return {
    id: `tmdb-s-${tvId}-${details.seasonNumber}`,
    number: details.seasonNumber,
    title: details.title,
    year,
    episodes: details.episodes.map((episode) => ({
      id: `tmdb-e-${tvId}-${episode.seasonNumber}-${episode.episodeNumber}`,
      number: episode.episodeNumber,
      title: episode.title,
      description:
        episode.overview.trim() || `${episode.title} — توضیحات این قسمت در TMDB ثبت نشده است.`,
      duration: episode.runtime ?? 45,
      thumbnail: episode.stillUrl || fallbackBackdrop,
      releaseDate: episode.airDate ?? "",
      sourceUrl: "",
    })),
  };
}

/**
 * Maps full TMDB details to the storefront `Title` shape. Season episode lists
 * are filled in separately from `seasonDetails` requests.
 */
export function mapTmdbDetails(details: TmdbTitleDetails, seasons?: Season[]): Title {
  const year = details.releaseYear ?? new Date().getFullYear();
  const description =
    details.overview.trim() || `${details.title} — اطلاعات این عنوان از TMDB دریافت شده است.`;
  const shortDescription = truncate(description, 220);
  const mappedSeasons =
    seasons ??
    details.seasons?.map((season) => ({
      id: `tmdb-s-${details.tmdbId}-${season.seasonNumber}`,
      number: season.seasonNumber,
      title: season.title,
      year: yearFromDate(season.airDate, year),
      episodes: [],
    }));
  return {
    ...baseTitle(details.mediaType, details.tmdbId),
    title: details.title,
    originalTitle: details.originalTitle || details.title,
    description,
    shortDescription,
    poster: details.posterUrl || FALLBACK_POSTER,
    backdrop: details.backdropUrl || details.posterUrl || FALLBACK_BACKDROP,
    trailerUrl: details.trailer?.url ?? "",
    releaseDate: details.releaseDate ?? `${year}-01-01`,
    releaseYear: year,
    runtime: details.runtime ?? (details.mediaType === "movie" ? 0 : 45),
    ageRating: details.ageRating || "",
    rating: details.rating,
    genres: details.genres.map((genre) => tmdbGenreKey(genre.id)),
    categories: [],
    cast: details.cast.map((member) => member.name),
    director: details.directors[0] ?? "",
    creators: details.creators,
    productionCompany: details.productionCompanies[0] ?? "",
    country: details.countries.join("، "),
    languages: details.languages.length ? details.languages : details.originalLanguage ? [details.originalLanguage.toUpperCase()] : [],
    subtitles: [],
    quality: "",
    featured: false,
    exclusive: false,
    trendingScore: details.popularity,
    popularity: details.popularity,
    views: 0,
    watchHours: 0,
    createdAt: new Date().toISOString(),
    seoTitle: `${details.title} | پرده`,
    seoDescription: shortDescription,
    seasons: mappedSeasons,
  };
}

/**
 * Resolves display genres for a title: local store genres take precedence, and
 * TMDB genre ids fall back to the bundled Persian name map.
 */
export function resolveTitleGenres(item: Title, storeGenres: Genre[]): { id: string; name: string }[] {
  return item.genres.map((id) => {
    const local = storeGenres.find((genre) => genre.id === id);
    if (local) return { id: local.id, name: local.name };
    const match = /^tmdb-genre-(\d+)$/.exec(id);
    if (match) return { id, name: tmdbGenreName(Number(match[1])) };
    return { id, name: id };
  });
}
