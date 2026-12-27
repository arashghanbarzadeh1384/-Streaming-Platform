import { api } from "@/lib/api/client";
import type {
  PlaybackProgressInput,
  PlaybackProgressResult,
  PlaybackService,
  PlaybackSession,
  StartPlaybackInput,
  WatchProgressEntry,
  WatchProgressService,
} from "@/services/interfaces/playback-service";

/**
 * Talks to the NestJS playback endpoints through the same-origin BFF.
 * The player never receives a hardcoded URL; every source comes from `start()`.
 */
export const apiPlaybackService: PlaybackService = {
  /** `POST /playback/start` — creates a PlaybackSession and returns the real playback URL. */
  start(input: StartPlaybackInput) {
    return api.post<PlaybackSession>("/playback/start", input);
  },

  /** `PATCH /playback/:sessionId/progress` — persists watch position and refreshes the session heartbeat. */
  progress(sessionId: string, input: PlaybackProgressInput) {
    return api.patch<PlaybackProgressResult>(`/playback/${encodeURIComponent(sessionId)}/progress`, input);
  },

  /** `POST /playback/:sessionId/end` — closes the session when the viewer leaves. */
  end(sessionId: string) {
    return api.post<{ ended: boolean }>(`/playback/${encodeURIComponent(sessionId)}/end`);
  },
};

/**
 * Reads persisted watch progress so the player can resume. This is the source of
 * truth for continue-watching; the local store is only a cache.
 */
export const apiWatchProgressService: WatchProgressService = {
  /** `GET /watch-progress?profileId=` */
  list(profileId: string) {
    return api.get<WatchProgressEntry[]>(`/watch-progress?profileId=${encodeURIComponent(profileId)}`);
  },

  /** `DELETE /watch-progress/:titleId?profileId=` */
  remove(profileId: string, titleId: string) {
    return api.delete<{ removed: boolean }>(
      `/watch-progress/${encodeURIComponent(titleId)}?profileId=${encodeURIComponent(profileId)}`,
    );
  },
};
