import Link from "next/link";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5 focus-visible:rounded-lg", className)} aria-label={`${siteConfig.name} - صفحه اصلی`}>
      <span className="relative flex size-9 items-center justify-center overflow-hidden rounded-xl brand-gradient text-[#1b1007] shadow-[0_8px_24px_-8px_rgba(244,184,96,.7)] transition-transform group-hover:scale-105">
        <Play className="size-4.5 fill-current ps-0.5" />
        <span className="absolute inset-x-0 bottom-0 h-[3px] bg-black/20" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-xl font-black tracking-tight text-foreground">{siteConfig.name}</span>
          <span className="mt-1 text-[8px] font-bold tracking-[0.34em] text-muted">PARDEH</span>
        </span>
      )}
    </Link>
  );
}
