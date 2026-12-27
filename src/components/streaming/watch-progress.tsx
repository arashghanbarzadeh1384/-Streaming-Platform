import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export function WatchProgress({ value, className, indicatorClassName }: { value: number; className?: string; indicatorClassName?: string }) {
  return <Progress value={Math.min(100, Math.max(0, value))} className={cn("h-1 bg-white/20", className)} indicatorClassName={cn("bg-secondary", indicatorClassName)} aria-label={`پیشرفت تماشا: ${Math.round(value)} درصد`} />;
}
