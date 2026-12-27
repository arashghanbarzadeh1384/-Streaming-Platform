"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Clapperboard,
  Film,
  FolderKanban,
  Globe,
  Layers,
  LayoutDashboard,
  ListVideo,
  PanelRightClose,
  PanelRightOpen,
  Settings,
  Star,
  Tags,
  Users,
  WalletCards,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";
import { useAppStore } from "@/stores/app-store";
import { cn } from "@/lib/utils";

const groups = [
  {
    label: "نمای کلی",
    items: [{ href: "/admin", label: "داشبورد", icon: LayoutDashboard }],
  },
  {
    label: "مدیریت محتوا",
    items: [
      { href: "/admin/titles", label: "عنوان‌ها", icon: Film },
      { href: "/admin/tmdb", label: "کشف TMDB", icon: Globe },
      { href: "/admin/series", label: "سریال‌ها", icon: ListVideo },
      { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: FolderKanban },
      { href: "/admin/genres", label: "ژانرها", icon: Tags },
      { href: "/admin/collections", label: "مجموعه‌ها", icon: Layers },
      { href: "/admin/people", label: "بازیگران و عوامل", icon: Users },
    ],
  },
  {
    label: "مخاطبان",
    items: [
      { href: "/admin/users", label: "کاربران", icon: Users },
      { href: "/admin/subscriptions", label: "اشتراک‌ها", icon: WalletCards },
      { href: "/admin/reviews", label: "نظرات", icon: Star },
      { href: "/admin/notifications", label: "اعلان‌ها", icon: Bell },
    ],
  },
  {
    label: "بینش و سیستم",
    items: [
      { href: "/admin/analytics", label: "تحلیل‌ها", icon: BarChart3 },
      { href: "/admin/settings", label: "تنظیمات", icon: Settings },
    ],
  },
];

interface AdminSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
  mobile?: boolean;
  onNavigate?: () => void;
}

export function AdminSidebar({ collapsed = false, onToggle, mobile = false, onNavigate }: AdminSidebarProps) {
  const pathname = usePathname();
  const titles = useAppStore((state) => state.titles);
  const users = useAppStore((state) => state.users);
  const pendingReviews = useAppStore((state) => state.reviews.filter((review) => review.status === "pending").length);

  const counts: Record<string, number> = {
    "/admin/titles": titles.length,
    "/admin/series": titles.filter((title) => title.type === "series").length,
    "/admin/users": users.length,
    "/admin/reviews": pendingReviews,
  };

  return (
    <aside className={cn("flex h-full flex-col border-e border-border bg-sidebar", collapsed ? "w-[78px]" : "w-[268px]", mobile && "w-full border-e-0")}>
      <div className={cn("flex h-18 shrink-0 items-center border-b border-border", collapsed ? "justify-center px-2" : "justify-between px-5")}>
        <Logo compact={collapsed} />
        {!collapsed && <Badge variant="secondary" className="text-[9px]">ADMIN</Badge>}
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-5">
            {!collapsed && <p className="mb-2 px-3 text-[10px] font-bold tracking-wider text-muted-2">{group.label}</p>}
            <div className="grid gap-1">
              {group.items.map((item) => {
                const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                const count = counts[item.href];
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active ? "bg-primary/12 text-primary" : "text-muted hover:bg-surface-2 hover:text-foreground",
                      collapsed && "justify-center px-2",
                    )}
                  >
                    {active && <span className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-primary" />}
                    <item.icon className="size-4.5 shrink-0" />
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    {!collapsed && count !== undefined && count > 0 && <span className={cn("rounded-md px-1.5 py-0.5 text-[10px]", active ? "bg-primary/15 text-primary" : "bg-surface-3 text-muted")}>{count}</span>}
                    {collapsed && count !== undefined && count > 0 && <span className="absolute end-2 top-2 size-1.5 rounded-full bg-primary" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {!mobile && (
        <div className="border-t border-border p-3">
          <Button variant="ghost" onClick={onToggle} className={cn("w-full justify-start text-muted", collapsed && "justify-center px-2")} aria-label={collapsed ? "باز کردن نوار کناری" : "جمع کردن نوار کناری"}>
            {collapsed ? <PanelRightOpen /> : <><PanelRightClose /><span>جمع کردن منو</span></>}
          </Button>
        </div>
      )}
      {mobile && (
        <div className="flex items-center gap-2 border-t border-border p-4 text-[11px] text-muted">
          <Clapperboard className="size-4 text-primary" /> پنل مدیریت پرده · نسخه نمایشی
        </div>
      )}
    </aside>
  );
}
