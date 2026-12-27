import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function FormSection({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-surface/55 p-5 sm:p-6", className)}>
      <div className="mb-5 border-b border-border pb-4">
        <h2 className="text-base font-bold">{title}</h2>
        {description && <p className="mt-1 text-xs leading-5 text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}
