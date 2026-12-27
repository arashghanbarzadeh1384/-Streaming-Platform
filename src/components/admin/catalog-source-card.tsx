"use client";

import { CloudDownload, Database, Loader2, RefreshCw, ServerCog } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormSection } from "@/components/admin/form-section";
import { useCatalogSync } from "@/hooks/use-catalog-sync";
import { useAppStore } from "@/stores/app-store";
import { formatRelative } from "@/lib/formatters";

/**
 * Admin control for the catalog data source. Lets operators force-sync the store
 * from the backend or fall back to the bundled demo catalog.
 */
export function CatalogSourceCard() {
  const { status, sync } = useCatalogSync();
  const catalogSource = useAppStore((state) => state.catalogSource);
  const catalogSyncedAt = useAppStore((state) => state.catalogSyncedAt);
  const catalogDirty = useAppStore((state) => state.catalogDirty);
  const resetDemoData = useAppStore((state) => state.resetDemoData);
  const syncing = status === "syncing";

  async function handleSync() {
    const ok = await sync(true);
    if (ok) toast.success("کاتالوگ از سرور همگام‌سازی شد.");
    else toast.error("اتصال به سرور برقرار نشد؛ دادهٔ نمایشی حفظ شد.");
  }

  function handleReset() {
    resetDemoData();
    toast.success("دادهٔ نمایشی بازنشانی شد.");
  }

  return (
    <FormSection
      title="منبع کاتالوگ"
      description="تعیین کنید داده‌های فیلم و سریال از سرویس واقعی خوانده شوند یا از دادهٔ نمایشی مرورگر."
    >
      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={catalogSource === "api" ? "default" : "secondary"}>
              {catalogSource === "api" ? <ServerCog className="size-3" /> : <Database className="size-3" />}
              {catalogSource === "api" ? "کاتالوگ از API" : "دادهٔ نمایشی محلی"}
            </Badge>
            {catalogDirty && <Badge variant="outline">دارای تغییرات محلی</Badge>}
          </div>
          <p className="text-xs leading-6 text-muted">
            {catalogSyncedAt
              ? `آخرین همگام‌سازی: ${formatRelative(catalogSyncedAt)}`
              : "هنوز همگام‌سازی‌ای انجام نشده است."}
            {" "}
            در حالت خودکار، اگر ویرایش محلی ثبت شده باشد، داده‌های سرور جایگزین نمی‌شوند.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleReset}>
            <RefreshCw /> بازنشانی به دادهٔ نمایشی
          </Button>
          <Button onClick={handleSync} disabled={syncing}>
            {syncing ? <Loader2 className="animate-spin" /> : <CloudDownload />}
            همگام‌سازی با سرور
          </Button>
        </div>
      </div>
    </FormSection>
  );
}
