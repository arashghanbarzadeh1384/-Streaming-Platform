import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/formatters";

export function Rating({
  value,
  className,
  showSource = false,
  sourceLabel = "امتیاز نمایشی",
}: {
  value: number;
  className?: string;
  showSource?: boolean;
  sourceLabel?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-bold", className)} title={`امتیاز (${sourceLabel})`}>
      <Star className="size-3.5 fill-primary text-primary" />
      <span>{formatNumber(value)}</span>
      {showSource && <span className="text-[10px] font-normal text-muted">{sourceLabel}</span>}
    </span>
  );
}
