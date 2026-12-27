import { beforeEach, describe, expect, it } from "vitest";
import { titles as seedTitles } from "@/data/mock/catalog";
import { useAppStore } from "@/stores/app-store";

const store = () => useAppStore.getState();

describe("app store", () => {
  beforeEach(() => {
    store().resetDemoData();
  });

  it("hydrates the catalog from an API snapshot and tracks local edits", () => {
    expect(store().catalogSource).toBe("mock");
    expect(store().catalogDirty).toBe(false);

    store().hydrateCatalog({
      titles: [seedTitles[0]],
      genres: [],
      categories: [],
      collections: [],
    });

    expect(store().titles).toHaveLength(1);
    expect(store().catalogSource).toBe("api");
    expect(store().catalogDirty).toBe(false);
    expect(store().catalogSyncedAt).toBeTruthy();

    store().upsertTitle(seedTitles[1]);
    expect(store().catalogDirty).toBe(true);

    store().resetDemoData();
    expect(store().catalogSource).toBe("mock");
    expect(store().catalogDirty).toBe(false);
  });

  it("adds and removes watchlist items and persists the result", () => {
    expect(store().watchlist).not.toContain("t-02");
    store().toggleWatchlist("t-02");
    expect(store().watchlist).toContain("t-02");

    const persisted = JSON.parse(localStorage.getItem("pardeh-app-store") ?? "{}") as {
      state?: { watchlist?: string[] };
    };
    expect(persisted.state?.watchlist).toContain("t-02");

    store().toggleWatchlist("t-02");
    expect(store().watchlist).not.toContain("t-02");
  });

  it("stores watch progress with a fresh timestamp and replaces older progress for the same title", () => {
    const before = Date.now();
    store().updateProgress({ titleId: "t-02", progressSeconds: 120, durationSeconds: 600 });
    const progress = store().progress.find((item) => item.titleId === "t-02");
    expect(progress).toMatchObject({ progressSeconds: 120, durationSeconds: 600 });
    expect(progress?.updatedAt).toBeTruthy();
    expect(new Date(progress?.updatedAt ?? 0).getTime()).toBeGreaterThanOrEqual(before);
    expect(store().progress[0].titleId).toBe("t-02");
  });

  it("supports title CRUD, duplicate, status changes, and featured toggles", () => {
    const source = store().titles[0];
    const originalCount = store().titles.length;

    store().duplicateTitle(source.id);
    expect(store().titles.length).toBe(originalCount + 1);
    const copy = store().titles[0];
    expect(copy.id).not.toBe(source.id);
    expect(copy.status).toBe("draft");
    expect(copy.featured).toBe(false);

    store().setTitleStatus([source.id], "draft");
    expect(store().titles.find((title) => title.id === source.id)?.status).toBe("draft");

    const featuredBefore = store().titles.find((title) => title.id === source.id)?.featured;
    store().toggleTitleFeatured(source.id);
    expect(store().titles.find((title) => title.id === source.id)?.featured).toBe(!featuredBefore);

    store().deleteTitles([copy.id]);
    expect(store().titles.some((title) => title.id === copy.id)).toBe(false);
  });

  it("supports season and episode CRUD plus episode ordering", () => {
    const series = store().titles.find((title) => title.type === "series" && title.seasons?.length);
    expect(series).toBeDefined();
    const season = series!.seasons![0];
    const originalEpisodeCount = season.episodes.length;
    const newEpisode = {
      ...season.episodes[0],
      id: "episode-test",
      number: originalEpisodeCount + 1,
      title: "Episode Test",
    };

    store().upsertEpisode(series!.id, season.id, newEpisode);
    let updatedSeries = store().titles.find((title) => title.id === series!.id);
    expect(updatedSeries?.seasons?.[0].episodes).toHaveLength(originalEpisodeCount + 1);

    store().reorderEpisode(series!.id, season.id, newEpisode.id, -1);
    updatedSeries = store().titles.find((title) => title.id === series!.id);
    const reordered = updatedSeries?.seasons?.[0].episodes ?? [];
    expect(reordered[originalEpisodeCount - 1].id).toBe(newEpisode.id);
    expect(reordered.map((episode) => episode.number)).toEqual(reordered.map((_, index) => index + 1));

    store().deleteEpisode(series!.id, season.id, newEpisode.id);
    expect(store().titles.find((title) => title.id === series!.id)?.seasons?.[0].episodes).toHaveLength(originalEpisodeCount);

    store().addSeason(series!.id, { number: 99, title: "Season Test", year: 2026 });
    expect(store().titles.find((title) => title.id === series!.id)?.seasons).toHaveLength((series!.seasons?.length ?? 0) + 1);
  });

  it("handles authentication roles and profile switching", () => {
    store().login("admin@pardeh.example", "Admin");
    expect(store().auth).toMatchObject({ isAuthenticated: true, role: "admin", name: "Admin" });

    store().logout();
    expect(store().auth.isAuthenticated).toBe(false);

    store().login("member@pardeh.example");
    expect(store().auth.role).toBe("member");

    store().setProfile("profile-2");
    expect(store().currentProfileId).toBe("profile-2");
    store().addProfile({
      name: "Test Profile",
      avatar: "/images/avatars/avatar-1.svg",
      kids: true,
      language: "fa",
      autoplay: false,
      quality: "720p",
      subtitles: true,
    });
    expect(store().profiles).toHaveLength(4);
  });

  it("moderates reviews and manages subscriptions and notifications", () => {
    const review = store().reviews[0];
    store().setReviewStatus(review.id, "hidden");
    expect(store().reviews.find((item) => item.id === review.id)?.status).toBe("hidden");

    store().addReview({ titleId: "t-01", userId: "u-01", rating: 5, text: "Test review" });
    const added = store().reviews[0];
    expect(added.status).toBe("pending");
    expect(added.id).toMatch(/^rev-/);
    store().deleteReview(added.id);
    expect(store().reviews.some((item) => item.id === added.id)).toBe(false);

    const subscription = store().subscriptions[0];
    store().updateSubscription({ ...subscription, status: "cancelled", autoRenew: false });
    expect(store().subscriptions.find((item) => item.id === subscription.id)).toMatchObject({
      status: "cancelled",
      autoRenew: false,
    });
    store().deleteSubscription(subscription.id);
    expect(store().subscriptions.some((item) => item.id === subscription.id)).toBe(false);

    const notification = store().notifications[0];
    store().updateNotification({ ...notification, status: "sent" });
    expect(store().notifications.find((item) => item.id === notification.id)?.status).toBe("sent");
    store().deleteNotification(notification.id);
    expect(store().notifications.some((item) => item.id === notification.id)).toBe(false);
  });

  it("resets demo data and clears persisted storage", () => {
    store().deleteTitles([store().titles[0].id]);
    store().toggleWatchlist("t-02");
    store().resetDemoData();

    expect(store().titles).toHaveLength(seedTitles.length);
    expect(store().watchlist).not.toContain("t-02");
    expect(localStorage.getItem("pardeh-app-store")).toBeNull();
  });
});
