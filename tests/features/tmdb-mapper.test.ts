import { describe, expect, it } from "vitest";
import {
  isTmdbSlug,
  mapTmdbDetails,
  mapTmdbPreview,
  mapTmdbSeasonDetails,
  parseTmdbSlug,
  resolveTitleGenres,
  tmdbGenreName,
  tmdbSlug,
} from "@/features/catalog/tmdb-mapper";
import type {
  TmdbSeasonDetails,
  TmdbTitleDetails,
  TmdbTitlePreview,
} from "@/services/interfaces/tmdb-service";
import type { Genre } from "@/types";

const preview: TmdbTitlePreview = {
  tmdbId: 550,
  mediaType: "movie",
  title: "باشگاه مشت‌زنی",
  originalTitle: "Fight Club",
  overview: "خلاصه فارسی",
  posterUrl: "https://image.tmdb.org/t/p/w500/p.jpg",
  backdropUrl: "https://image.tmdb.org/t/p/w1280/b.jpg",
  releaseYear: 1999,
  rating: 8.4,
  popularity: 90,
  genreIds: [18, 53],
  originalLanguage: "en",
};

const details: TmdbTitleDetails = {
  tmdbId: 1396,
  mediaType: "series",
  title: "Breaking Bad",
  originalTitle: "Breaking Bad",
  overview: "خلاصه سریال",
  tagline: "",
  posterUrl: "https://image.tmdb.org/t/p/w500/p.jpg",
  backdropUrl: "https://image.tmdb.org/t/p/w1280/b.jpg",
  releaseDate: "2008-01-20",
  releaseYear: 2008,
  runtime: 45,
  rating: 8.9,
  voteCount: 1000,
  popularity: 200,
  ageRating: "+18",
  genres: [{ id: 18, name: "Drama" }],
  cast: [{ tmdbId: 1, name: "برایان کرانستون", character: "Walter", profileUrl: "", order: 0 }],
  directors: [],
  creators: ["وینس گیلیگان"],
  productionCompanies: ["Sony Pictures"],
  countries: ["آمریکا"],
  languages: ["English"],
  originalLanguage: "en",
  status: "Ended",
  trailer: { key: "abc", site: "YouTube", type: "Trailer", official: true, url: "https://www.youtube.com/watch?v=abc" },
  seasons: [
    { tmdbId: 1, seasonNumber: 1, title: "فصل ۱", overview: "", posterUrl: "", airDate: "2008-01-20", episodeCount: 7 },
  ],
};

const season: TmdbSeasonDetails = {
  tmdbId: 1,
  seasonNumber: 1,
  title: "فصل ۱",
  overview: "",
  posterUrl: "",
  airDate: "2008-01-20",
  episodes: [
    { tmdbId: 10, seasonNumber: 1, episodeNumber: 1, title: "Pilot", overview: "قسمت اول", stillUrl: "", airDate: "2008-01-20", runtime: 58, rating: 8.7 },
  ],
};

describe("tmdb-mapper", () => {
  it("builds and parses TMDB slugs", () => {
    expect(tmdbSlug("movie", 550)).toBe("tmdb-movie-550");
    expect(tmdbSlug("series", 1396)).toBe("tmdb-tv-1396");
    expect(parseTmdbSlug("tmdb-tv-1396")).toEqual({ mediaType: "series", tmdbId: 1396 });
    expect(parseTmdbSlug("t-01")).toBeNull();
    expect(isTmdbSlug("tmdb-movie-1")).toBe(true);
  });

  it("maps a TMDB preview into a storefront Title", () => {
    const mapped = mapTmdbPreview(preview);
    expect(mapped).toMatchObject({
      id: "tmdb-movie-550",
      slug: "tmdb-movie-550",
      type: "movie",
      title: "باشگاه مشت‌زنی",
      originalTitle: "Fight Club",
      status: "published",
      poster: preview.posterUrl,
      backdrop: preview.backdropUrl,
      releaseYear: 1999,
      rating: 8.4,
      genres: ["tmdb-genre-18", "tmdb-genre-53"],
      trailerUrl: "",
    });
  });

  it("maps TMDB details including seasons and cast", () => {
    const mapped = mapTmdbDetails(details);
    expect(mapped).toMatchObject({
      id: "tmdb-tv-1396",
      type: "series",
      title: "Breaking Bad",
      ageRating: "+18",
      cast: ["برایان کرانستون"],
      creators: ["وینس گیلیگان"],
      productionCompany: "Sony Pictures",
      country: "آمریکا",
      genres: ["tmdb-genre-18"],
    });
    expect(mapped.seasons).toHaveLength(1);
    expect(mapped.seasons?.[0].number).toBe(1);
    expect(mapped.seasons?.[0].episodes).toEqual([]);
  });

  it("maps season details into local Episode shape", () => {
    const mapped = mapTmdbSeasonDetails(season, 1396, "/images/backdrops/backdrop-01.svg");
    expect(mapped.episodes[0]).toMatchObject({
      id: "tmdb-e-1396-1-1",
      number: 1,
      title: "Pilot",
      duration: 58,
      sourceUrl: "",
    });
  });

  it("resolves display genres from local store or the TMDB name map", () => {
    const storeGenres: Genre[] = [
      { id: "g-drama", name: "درام", slug: "drama", description: "", artwork: "", color: "" },
    ];
    const mapped = mapTmdbPreview(preview);
    const resolved = resolveTitleGenres(mapped, storeGenres);
    expect(resolved).toEqual([
      { id: "tmdb-genre-18", name: tmdbGenreName(18) },
      { id: "tmdb-genre-53", name: tmdbGenreName(53) },
    ]);
    expect(tmdbGenreName(28)).toBe("اکشن");
  });
});
