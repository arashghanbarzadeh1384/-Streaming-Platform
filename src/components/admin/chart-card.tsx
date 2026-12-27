import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ChartCard({ title, description, action, children, className }: { title: string; description?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-surface/60 p-5", className)}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div><h2 className="text-base font-bold">{title}</h2>{description && <p className="mt-1 text-xs text-muted">{description}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}
