"use client";

import { useEffect } from "react";
import { isApiEnabled } from "@/lib/api/config";
import { ApiError } from "@/lib/api/types";
import { apiAuthService } from "@/services/api/auth-service";
import { toSessionSnapshot } from "@/services/api/session-mapper";
import { useAppStore } from "@/stores/app-store";

/**
 * Keeps the client auth state aligned with the real backend session.
 *
 * - When a valid session exists, mock auth/profiles are replaced with real ones
 *   (real profile ids are required for `POST /playback/start`).
 * - A `401` means the API is reachable but the visitor is not logged in, so we
 *   mark the session as unauthenticated.
 * - Any other failure (API disabled / offline) leaves the existing demo state
 *   untouched so the offline portfolio demo keeps working.
 */
export function useSessionSync() {
  useEffect(() => {
    if (!isApiEnabled()) return;
    let cancelled = false;

    void (async () => {
      try {
        const user = await apiAuthService.me();
        if (cancelled) return;
        useAppStore.getState().setSession(toSessionSnapshot(user));
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          useAppStore.getState().setSession({
            isAuthenticated: false,
            name: "",
            email: "",
            role: "member",
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);
}
