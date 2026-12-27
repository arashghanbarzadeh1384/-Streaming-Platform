"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isApiEnabled } from "@/lib/api/config";
import { ApiError } from "@/lib/api/types";
import { apiPlaybackService, apiWatchProgressService } from "@/services/api/playback-service";
import type { PlaybackSession } from "@/services/interfaces/playback-service";
import { useAppStore } from "@/stores/app-store";

export type PlaybackStatus =
  | "loading"
  | "ready"
  | "error"
  | "auth-required"
  | "no-source"
  | "offline";

export interface UsePlaybackSessionResult {
  status: PlaybackStatus;
  session: PlaybackSession | null;
  error: string | null;
  /** Seconds to resume from, taken from the server-side watch progress (0 when none). */
  resumeSeconds: number;
  retry: () => void;
  reportProgress: (positionSeconds: number, durationSeconds: number) => void;
  endSession: () => void;
}

interface Params {
  titleId: string;
  episodeId?: string;
}

interface RemoteState {
  status: PlaybackStatus;
  session: PlaybackSession | null;
  error: string | null;
  resumeSeconds: number;
}

const INITIAL_STATE: RemoteState = { status: "loading", session: null, error: null, resumeSeconds: 0 };

/**
 * Owns the real playback lifecycle for a title/episode:
 * 1. requests a `PlaybackSession` from the backend (real playback URL),
 * 2. loads any server-side watch progress for resume,
 * 3. exposes throttled progress reporting and session teardown.
 *
 * Requests are guarded against races so switching episodes never plays the wrong
 * source, and the offline/unauthenticated states are derived (not stored) to keep
 * the effect free of synchronous state updates.
 */
export function usePlaybackSession({ titleId, episodeId }: Params): UsePlaybackSessionResult {
  const profileId = useAppStore((state) => state.currentProfileId);
  const isAuthenticated = useAppStore((state) => state.auth.isAuthenticated);

  const [remote, setRemote] = useState<RemoteState>(INITIAL_STATE);
  const [reloadKey, setReloadKey] = useState(0);

  const sessionIdRef = useRef<string | null>(null);
  const attemptRef = useRef(0);

  const apiOffline = !isApiEnabled();
  const needsAuth = !apiOffline && (!isAuthenticated || !profileId);

  const closeSession = useCallback((sessionId: string | null) => {
    if (!sessionId) return;
    void apiPlaybackService.end(sessionId).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (apiOffline || needsAuth) return;

    const attempt = attemptRef.current + 1;
    attemptRef.current = attempt;
    let cancelled = false;

    const previousSessionId = sessionIdRef.current;
    sessionIdRef.current = null;
    closeSession(previousSessionId);

    void (async () => {
      try {
        const [started, progress] = await Promise.all([
          apiPlaybackService.start({ profileId, titleId, episodeId }),
          apiWatchProgressService.list(profileId).catch(() => []),
        ]);
        if (cancelled || attemptRef.current !== attempt) {
          closeSession(started.sessionId);
          return;
        }
        sessionIdRef.current = started.sessionId;
        if (!started.playbackUrl) {
          setRemote({ status: "no-source", session: started, error: null, resumeSeconds: 0 });
          return;
        }
        const match = progress.find(
          (entry) => entry.titleId === titleId && (entry.episodeId ?? undefined) === (episodeId ?? undefined),
        );
        setRemote({
          status: "ready",
          session: started,
          error: null,
          resumeSeconds: match && !match.completed ? match.progressSeconds : 0,
        });
      } catch (caught) {
        if (cancelled || attemptRef.current !== attempt) return;
        if (caught instanceof ApiError && caught.status === 401) {
          setRemote({ status: "auth-required", session: null, error: null, resumeSeconds: 0 });
          return;
        }
        setRemote({
          status: "error",
          session: null,
          error:
            caught instanceof ApiError
              ? caught.message
              : "ارتباط با سرور پخش برقرار نشد. اتصال شبکه را بررسی کنید.",
          resumeSeconds: 0,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apiOffline, closeSession, episodeId, needsAuth, profileId, reloadKey, titleId]);

  useEffect(
    () => () => {
      attemptRef.current += 1;
      closeSession(sessionIdRef.current);
      sessionIdRef.current = null;
    },
    [closeSession],
  );

  const reportProgress = useCallback(
    (positionSeconds: number, durationSeconds: number) => {
      if (durationSeconds <= 0) return;
      // Mirror to the local store as an optimistic cache so continue-watching stays snappy;
      // the server remains the source of truth.
      useAppStore.getState().updateProgress({
        titleId,
        episodeId,
        progressSeconds: Math.round(positionSeconds),
        durationSeconds: Math.round(durationSeconds),
      });
      const sessionId = sessionIdRef.current;
      if (!sessionId) return;
      void apiPlaybackService
        .progress(sessionId, {
          positionSeconds: Math.round(positionSeconds),
          durationSeconds: Math.round(durationSeconds),
        })
        .catch(() => undefined);
    },
    [episodeId, titleId],
  );

  const retry = useCallback(() => {
    setRemote(INITIAL_STATE);
    setReloadKey((key) => key + 1);
  }, []);

  const endSession = useCallback(() => {
    const sessionId = sessionIdRef.current;
    sessionIdRef.current = null;
    closeSession(sessionId);
  }, [closeSession]);

  const status: PlaybackStatus = apiOffline ? "offline" : needsAuth ? "auth-required" : remote.status;

  return {
    status,
    session: remote.session,
    error: remote.error,
    resumeSeconds: remote.resumeSeconds,
    retry,
    reportProgress,
    endSession,
  };
}
