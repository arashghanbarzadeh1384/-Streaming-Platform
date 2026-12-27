"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface Option {
  value: string;
  label: string;
}

export function MultiSelectChips({ options, value, onChange, ariaLabel }: { options: Option[]; value: string[]; onChange: (value: string[]) => void; ariaLabel?: string }) {
  function toggle(option: string) {
    onChange(value.includes(option) ? value.filter((item) => item !== option) : [...value, option]);
  }
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const selected = value.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(option.value)}
            className={cn("inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors", selected ? "border-primary/50 bg-primary/12 text-primary" : "border-border bg-surface-2 text-muted hover:border-border-strong hover:text-foreground")}
          >
            {selected && <Check className="size-3.5" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
