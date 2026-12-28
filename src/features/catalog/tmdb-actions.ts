import { api } from "@/lib/api/client";
import { fetchCatalogSnapshot } from "@/services/api/catalog-service";
import { apiTmdbService } from "@/services/api/tmdb-service";
import { useAppStore } from "@/stores/app-store";
import type { Title } from "@/types";
import { parseTmdbSlug } from "./tmdb-mapper";

/**
 * Refreshes the local storefront catalog from the backend after an on-demand
 * import. Skipped when an admin has unsaved local catalog edits so those edits
 * are never overwritten.
 */
export async function refreshCatalogAfterImport(): Promise<void> {
  if (useAppStore.getState().catalogDirty) return;
  try {
    const snapshot = await fetchCatalogSnapshot();
    if (snapshot.titles.length) useAppStore.getState().hydrateCatalog(snapshot);
  } catch {
    // The imported title still exists server-side; the next sync will pick it up.
  }
}

/**
 * Ensures a live TMDB title exists in the local database and returns the local
 * `Title` (with real database ids). Local titles are returned untouched.
 */
export async function ensureLocalTitle(item: Title): Promise<Title> {
  const parsed = parseTmdbSlug(item.slug);
  if (!parsed) return item;

  const result = await apiTmdbService.importToLibrary({
    mediaType: parsed.mediaType,
    tmdbId: parsed.tmdbId,
  });
  const local = await api.get<Title>(`/titles/${encodeURIComponent(result.slug)}`);
  await refreshCatalogAfterImport();
  return local;
}

/** Builds the watch URL for a local title, resolving a series episode when given. */
export function buildWatchPath(
  local: Title,
  selection?: { seasonNumber?: number; episodeNumber?: number },
): string {
  if (local.type !== "series") return `/watch/${local.id}`;
  const season =
    local.seasons?.find((entry) => entry.number === selection?.seasonNumber) ?? local.seasons?.[0];
  const episode =
    season?.episodes.find((entry) => entry.number === selection?.episodeNumber) ?? season?.episodes[0];
  return episode ? `/watch/${local.id}?episode=${episode.id}` : `/watch/${local.id}`;
}
