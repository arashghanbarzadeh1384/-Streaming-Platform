"use client";

import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/formatters";
import type { Season } from "@/types";

interface SeasonSelectorProps {
  seasons: Season[];
  value: string;
  onChange: (seasonId: string) => void;
}

export function SeasonSelector({ seasons, value, onChange }: SeasonSelectorProps) {
  return (
    <div role="tablist" aria-label="انتخاب فصل" className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
      {seasons.map((season) => (
        <button
          key={season.id}
          role="tab"
          aria-selected={value === season.id}
          onClick={() => onChange(season.id)}
          className={cn(
            "shrink-0 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all",
            value === season.id ? "border-primary/50 bg-primary/12 text-primary" : "border-border bg-surface-2 text-muted hover:border-border-strong hover:text-foreground",
          )}
        >
          فصل {formatNumber(season.number)}
          <span className="ms-2 text-[11px] font-normal opacity-70">{formatNumber(season.episodes.length)} قسمت</span>
        </button>
      ))}
    </div>
  );
}
