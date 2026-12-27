"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/formatters";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

function getPages(page: number, total: number) {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);
  if (page <= 3) return [1, 2, 3, 4, "end", total] as const;
  if (page >= total - 2) return [1, "start", total - 3, total - 2, total - 1, total] as const;
  return [1, "start", page - 1, page, page + 1, "end", total] as const;
}

export function Pagination({ page, totalPages, onPageChange, className }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="صفحه‌بندی" className={cn("flex items-center justify-center gap-1.5", className)}>
      <Button variant="secondary" size="icon-sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="صفحه قبل">
        <ChevronRight />
      </Button>
      {getPages(page, totalPages).map((item) =>
        typeof item === "number" ? (
          <Button
            key={item}
            variant={item === page ? "default" : "ghost"}
            size="icon-sm"
            onClick={() => onPageChange(item)}
            aria-current={item === page ? "page" : undefined}
          >
            {formatNumber(item)}
          </Button>
        ) : (
          <span key={item} className="px-1.5 text-muted">…</span>
        ),
      )}
      <Button variant="secondary" size="icon-sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="صفحه بعد">
        <ChevronLeft />
      </Button>
    </nav>
  );
}
