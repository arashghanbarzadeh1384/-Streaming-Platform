import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export function TableToolbar({ searchValue, onSearchChange, searchPlaceholder = "جست‌وجو...", children }: { searchValue: string; onSearchChange: (value: string) => void; searchPlaceholder?: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="relative w-full lg:max-w-xs">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input value={searchValue} onChange={(event) => onSearchChange(event.target.value)} placeholder={searchPlaceholder} className="ps-9" aria-label={searchPlaceholder} />
      </div>
      {children && <div className="flex flex-1 flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
