import Link from "next/link";
import { Badge, type BadgeProps } from "@/components/ui/badge";

export function GenreBadge({ id, name, variant = "secondary" }: { id: string; name: string; variant?: BadgeProps["variant"] }) {
  return (
    <Link href={`/browse?genre=${encodeURIComponent(id)}`} className="rounded-md transition-colors hover:border-primary/40 hover:text-primary">
      <Badge variant={variant}>{name}</Badge>
    </Link>
  );
}
