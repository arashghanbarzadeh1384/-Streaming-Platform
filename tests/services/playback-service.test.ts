import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiPlaybackService, apiWatchProgressService } from "@/services/api/playback-service";
import { ApiError } from "@/lib/api/types";

function envelope(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify({ success: true, requestId: "r1", data }), {
    status: 200,
    headers: { "content-type": "application/json" },
    ...init,
  });
}

function errorResponse(status: number, code: string, message: string) {
  return new Response(JSON.stringify({ success: false, error: { code, message } }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("apiPlaybackService", () => {
  beforeEach(() => {
    document.cookie = "pardeh_csrf=csrf-token";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts a session and returns the real playback URL", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      envelope({
        sessionId: "s-1",
        titleId: "t-01",
        episodeId: null,
        episode: null,
        playbackUrl: "https://cdn.example/movie.mp4",
        isDemoAsset: false,
        drm: null,
        qualities: ["auto"],
        subtitles: [],
        audioTracks: [],
        expiresIn: 600,
        plan: { id: "plan-basic", quality: "720p", screens: 1 },
      }),
    );
    vi.stubGlobal("fetch", fetcher);

    const session = await apiPlaybackService.start({ profileId: "p-1-1", titleId: "t-01" });

    expect(session.playbackUrl).toBe("https://cdn.example/movie.mp4");
    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/playback/start");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ profileId: "p-1-1", titleId: "t-01" }));
  });

  it("reports progress to the session-scoped endpoint", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      envelope({ titleId: "t-01", progressSeconds: 42, durationSeconds: 600, completed: false, updatedAt: "now" }),
    );
    vi.stubGlobal("fetch", fetcher);

    await apiPlaybackService.progress("s-1", { positionSeconds: 42, durationSeconds: 600 });

    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/playback/s-1/progress");
    expect(init.method).toBe("PATCH");
  });

  it("ends a session", async () => {
    const fetcher = vi.fn().mockResolvedValue(envelope({ ended: true }));
    vi.stubGlobal("fetch", fetcher);

    await expect(apiPlaybackService.end("s-1")).resolves.toEqual({ ended: true });
    const [url] = fetcher.mock.calls[0] as [string];
    expect(url).toBe("/api/v1/playback/s-1/end");
  });

  it("surfaces entitlement failures as ApiError", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(errorResponse(403, "STREAM_LIMIT_REACHED", "limit")));

    const error = await apiPlaybackService.start({ profileId: "p-1-1", titleId: "t-01" }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 403, code: "STREAM_LIMIT_REACHED" });
  });
});

describe("apiWatchProgressService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches resume progress for a profile", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      envelope([{ titleId: "t-01", progressSeconds: 120, durationSeconds: 600, completed: false, updatedAt: "now" }]),
    );
    vi.stubGlobal("fetch", fetcher);

    const result = await apiWatchProgressService.list("p-1-1");
    expect(result[0].progressSeconds).toBe(120);
    const [url] = fetcher.mock.calls[0] as [string];
    expect(url).toBe("/api/v1/watch-progress?profileId=p-1-1");
  });
});
