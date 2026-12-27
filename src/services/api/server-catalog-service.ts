import "server-only";
import { serverApiFetch } from "@/lib/api/server";
import { mockCatalogService } from "@/services/mock/catalog-service";
import type { Title } from "@/types";

/**
 * Server-side catalog lookup used by Server Components and `generateMetadata`.
 *
 * It prefers the live API and falls back to the bundled demo catalog so metadata
 * and static rendering keep working when the backend is not reachable (e.g. during
 * a build without the API running).
 */
export async function getTitleBySlugServer(slug: string): Promise<Title | null> {
  try {
    const title = await serverApiFetch<Title>(`/titles/${encodeURIComponent(slug)}`, { timeoutMs: 2500 });
    if (title) return title;
  } catch {
    // API unavailable — fall through to bundled demo data.
  }
  return mockCatalogService.getTitleBySlug(slug);
}
