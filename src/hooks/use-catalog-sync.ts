"use client";

import { useCallback, useEffect, useState } from "react";
import { isApiEnabled } from "@/lib/api/config";
import { fetchCatalogSnapshot } from "@/services/api/catalog-service";
import { useAppStore } from "@/stores/app-store";

export type CatalogSyncStatus = "idle" | "syncing" | "synced" | "skipped" | "offline";

/**
 * Keeps the client catalog in sync with the backend on first load.
 *
 * Hydration is intentionally non-destructive: if an admin has already edited the
 * catalog locally (catalogDirty), the remote snapshot is skipped so local work is
 * never silently overwritten. A forced sync is always available from admin settings.
 */
export function useCatalogSync() {
  const [status, setStatus] = useState<CatalogSyncStatus>("idle");

  const sync = useCallback(async (force = false): Promise<boolean> => {
    if (!isApiEnabled()) {
      setStatus("skipped");
      return false;
    }
    const current = useAppStore.getState();
    if (!force && current.catalogDirty) {
      setStatus("skipped");
      return false;
    }
    setStatus("syncing");
    try {
      const snapshot = await fetchCatalogSnapshot();
      if (!snapshot.titles.length) {
        setStatus("offline");
        return false;
      }
      useAppStore.getState().hydrateCatalog(snapshot);
      setStatus("synced");
      return true;
    } catch {
      setStatus("offline");
      return false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const waitForHydration = () =>
      new Promise<void>((resolve) => {
        if (useAppStore.persist.hasHydrated()) {
          resolve();
          return;
        }
        const timeout = setTimeout(() => {
          unsubscribe();
          resolve();
        }, 1500);
        const unsubscribe = useAppStore.persist.onFinishHydration(() => {
          clearTimeout(timeout);
          unsubscribe();
          resolve();
        });
      });

    void (async () => {
      await waitForHydration();
      if (!cancelled) await sync();
    })();

    return () => {
      cancelled = true;
    };
  }, [sync]);

  return { status, sync };
}
