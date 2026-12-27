import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  className?: string;
  action?: React.ReactNode;
}

export function SectionHeading({ title, subtitle, href, linkLabel = "مشاهده همه", className, action }: SectionHeadingProps) {
  return (
    <div className={cn("mb-5 flex items-end justify-between gap-4", className)}>
      <div>
        <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action ?? (href ? (
        <Link href={href} className="group inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-primary">
          {linkLabel}
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" />
        </Link>
      ) : null)}
    </div>
  );
}
