"use client";

import { useSyncExternalStore } from "react";
import { useAppStore } from "@/stores/app-store";

export function useStoreHydrated() {
  return useSyncExternalStore(
    (onStoreChange) => useAppStore.persist.onFinishHydration(onStoreChange),
    () => useAppStore.persist.hasHydrated(),
    () => false,
  );
}
