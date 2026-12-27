"use client";

import { useEffect, type ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useCatalogSync } from "@/hooks/use-catalog-sync";
import { useSessionSync } from "@/hooks/use-session-sync";
import { useAppStore } from "@/stores/app-store";

export function AppProviders({ children }: { children: ReactNode }) {
  useCatalogSync();
  useSessionSync();

  useEffect(() => {
    void useAppStore.persist.rehydrate();
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <TooltipProvider delayDuration={200}>
        {children}
        <Toaster
          position="bottom-left"
          dir="rtl"
          richColors
          toastOptions={{
            style: {
              background: "var(--surface-2)",
              border: "1px solid var(--border-strong)",
              color: "var(--foreground)",
              fontFamily: "var(--font-vazirmatn)",
            },
          }}
        />
      </TooltipProvider>
    </ThemeProvider>
  );
}
