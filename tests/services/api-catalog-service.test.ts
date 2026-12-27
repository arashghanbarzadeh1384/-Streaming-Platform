import { afterEach, describe, expect, it, vi } from "vitest";
import { apiCatalogService, fetchCatalogSnapshot } from "@/services/api/catalog-service";
import { titles as mockTitles } from "@/data/mock/catalog";

function envelope(data: unknown) {
  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("apiCatalogService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("unwraps paginated titles from the API", async () => {
    const sample = mockTitles.slice(0, 2);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        envelope({ items: sample, meta: { page: 1, pageSize: 100, total: 2, totalPages: 1 } }),
      ),
    );

    const result = await apiCatalogService.getTitles({ type: "movie" });
    expect(result).toHaveLength(2);
    expect(result[0].slug).toBe(sample[0].slug);
  });

  it("maps collections to the storefront shape", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        envelope([
          {
            id: "c-1",
            title: "مجموعه",
            slug: "c-1",
            description: "…",
            image: "",
            titleIds: ["t-01"],
            items: mockTitles.slice(0, 1),
            order: 1,
            visible: true,
            featured: true,
            startsAt: "",
            endsAt: "",
          },
        ]),
      ),
    );

    const [collection] = await apiCatalogService.getCollections();
    expect(collection).toMatchObject({ id: "c-1", titleIds: ["t-01"] });
    expect("items" in collection).toBe(false);
  });

  it("falls back to the bundled catalog when the API fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    const result = await apiCatalogService.search("تهران");
    expect(Array.isArray(result)).toBe(true);
  });

  it("fetches a full snapshot in parallel", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) => {
        if (url.includes("/titles")) {
          return Promise.resolve(envelope({ items: mockTitles.slice(0, 3), meta: { page: 1, pageSize: 200, total: 3, totalPages: 1 } }));
        }
        return Promise.resolve(envelope([]));
      }),
    );

    const snapshot = await fetchCatalogSnapshot();
    expect(snapshot.titles).toHaveLength(3);
    expect(snapshot.genres).toEqual([]);
    expect(snapshot.categories).toEqual([]);
    expect(snapshot.collections).toEqual([]);
  });
});
