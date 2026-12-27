import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/formatters";

export function Rating({ value, className, showSource = false }: { value: number; className?: string; showSource?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-bold", className)} title="امتیاز نمایشی (داده نمونه)">
      <Star className="size-3.5 fill-primary text-primary" />
      <span>{formatNumber(value)}</span>
      {showSource && <span className="text-[10px] font-normal text-muted">امتیاز نمایشی</span>}
    </span>
  );
}
