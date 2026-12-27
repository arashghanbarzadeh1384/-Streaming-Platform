import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  hint?: string;
  change?: number;
  icon: LucideIcon;
  accent?: "primary" | "secondary" | "blue" | "green" | "violet";
}

const accents = {
  primary: "bg-primary/10 text-primary border-primary/20",
  secondary: "bg-secondary/10 text-secondary border-secondary/20",
  blue: "bg-sky-400/10 text-sky-400 border-sky-400/20",
  green: "bg-emerald-400/10 text-emerald-400 border-emerald-400/20",
  violet: "bg-violet-400/10 text-violet-400 border-violet-400/20",
};

export function StatCard({ title, value, hint, change, icon: Icon, accent = "primary" }: StatCardProps) {
  const positive = (change ?? 0) >= 0;
  return (
    <article className="rounded-2xl border border-border bg-surface/60 p-5 transition-colors hover:border-border-strong">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted">{title}</p>
          <p className="mt-2 text-2xl font-black tracking-tight">{value}</p>
        </div>
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl border", accents[accent])}><Icon className="size-5" /></span>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2 text-[11px]">
        {change !== undefined ? (
          <span className={cn("inline-flex items-center gap-1 font-semibold", positive ? "text-success" : "text-danger")}>
            {positive ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {Math.abs(change)}٪
          </span>
        ) : <span />}
        {hint && <span className="text-muted-2">{hint}</span>}
      </div>
    </article>
  );
}
