import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/formatters";

export function BulkActionToolbar({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  if (count === 0) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/8 px-3 py-2.5">
      <span className="me-2 text-xs font-semibold text-primary">{formatNumber(count)} مورد انتخاب شده</span>
      {children}
      <Button variant="ghost" size="sm" onClick={onClear} className="ms-auto"><X /> لغو انتخاب</Button>
    </div>
  );
}
