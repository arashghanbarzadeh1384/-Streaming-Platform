"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, Home } from "lucide-react";

const labels: Record<string, string> = {
  admin: "داشبورد",
  titles: "عنوان‌ها",
  tmdb: "کشف TMDB",
  series: "سریال‌ها",
  categories: "دسته‌بندی‌ها",
  genres: "ژانرها",
  collections: "مجموعه‌ها",
  people: "بازیگران و عوامل",
  users: "کاربران",
  subscriptions: "اشتراک‌ها",
  reviews: "نظرات",
  notifications: "اعلان‌ها",
  analytics: "تحلیل‌ها",
  settings: "تنظیمات",
  new: "افزودن",
  edit: "ویرایش",
  seasons: "فصل‌ها",
  episodes: "قسمت‌ها",
};

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const isDynamic = !labels[segment] && index > 1;
    return {
      label: labels[segment] ?? (isDynamic ? (segments[index - 1] === "series" ? "سریال" : segments[index - 1] === "titles" ? "عنوان" : "جزئیات") : segment),
      href: isDynamic ? null : href,
    };
  });

  return (
    <nav aria-label="مسیر صفحه" className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
      <Link href="/admin" className="hidden items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-surface-2 hover:text-foreground sm:inline-flex"><Home className="size-3.5" /> پنل</Link>
      {crumbs.slice(1).map((crumb, index) => (
        <span key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
          <ChevronLeft className="size-3 text-muted-2" />
          {crumb.href && index < crumbs.length - 2 ? <Link href={crumb.href} className="truncate rounded-md px-1 py-1 hover:text-foreground">{crumb.label}</Link> : <span className="truncate font-medium text-foreground">{crumb.label}</span>}
        </span>
      ))}
    </nav>
  );
}
