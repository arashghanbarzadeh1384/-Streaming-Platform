import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { usePlaybackSession } from "@/features/player/use-playback-session";
import { useAppStore } from "@/stores/app-store";

function envelope(data: unknown) {
  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

function playbackSession(playbackUrl: string | null, sessionId = "s-1") {
  return {
    sessionId,
    titleId: "t-01",
    episodeId: null,
    episode: null,
    playbackUrl,
    isDemoAsset: true,
    drm: null,
    qualities: ["auto"],
    subtitles: [],
    audioTracks: [],
    expiresIn: 600,
    plan: { id: "plan-basic", quality: "720p", screens: 1 },
  };
}

describe("usePlaybackSession", () => {
  beforeEach(() => {
    useAppStore.setState({
      currentProfileId: "p-1-1",
      auth: { isAuthenticated: true, name: "آرمین", email: "user1@pardeh.example", role: "member" },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts a session and exposes the real URL plus server resume position", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) => {
        if (url.includes("/playback/start")) return Promise.resolve(envelope(playbackSession("https://cdn.example/a.mp4")));
        if (url.includes("/watch-progress")) {
          return Promise.resolve(
            envelope([{ titleId: "t-01", progressSeconds: 120, durationSeconds: 600, completed: false, updatedAt: "now" }]),
          );
        }
        return Promise.resolve(envelope(null));
      }),
    );

    const { result } = renderHook(() => usePlaybackSession({ titleId: "t-01" }));

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.session?.playbackUrl).toBe("https://cdn.example/a.mp4");
    await waitFor(() => expect(result.current.resumeSeconds).toBe(120));
  });

  it("reports 'no-source' when the backend returns a session without a URL", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) =>
        url.includes("/watch-progress") ? Promise.resolve(envelope([])) : Promise.resolve(envelope(playbackSession(null))),
      ),
    );

    const { result } = renderHook(() => usePlaybackSession({ titleId: "t-01" }));

    await waitFor(() => expect(result.current.status).toBe("no-source"));
  });

  it("requires auth when no profile is active", () => {
    useAppStore.setState({ auth: { isAuthenticated: false, name: "", email: "", role: "member" } });
    const { result } = renderHook(() => usePlaybackSession({ titleId: "t-01" }));
    expect(result.current.status).toBe("auth-required");
  });
});
