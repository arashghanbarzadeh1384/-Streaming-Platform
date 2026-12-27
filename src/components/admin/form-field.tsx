import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function FormField({ label, htmlFor, error, hint, required, children, className }: { label: string; htmlFor?: string; error?: string; hint?: string; required?: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium">{label}{required && <span className="ms-1 text-danger">*</span>}</label>
      {children}
      {error ? <p role="alert" className="text-xs text-danger">{error}</p> : hint ? <p className="text-[11px] leading-5 text-muted-2">{hint}</p> : null}
    </div>
  );
}
