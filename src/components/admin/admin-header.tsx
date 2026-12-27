"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, ExternalLink, LogOut, Menu, Search, Settings, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Breadcrumbs } from "@/components/admin/breadcrumbs";
import { StatusBadge } from "@/components/admin/status-badge";
import { useAppStore } from "@/stores/app-store";
import { formatRelative } from "@/lib/formatters";

export function AdminHeader({ onOpenMobile }: { onOpenMobile: () => void }) {
  const router = useRouter();
  const notifications = useAppStore((state) => state.notifications);
  const auth = useAppStore((state) => state.auth);
  const logout = useAppStore((state) => state.logout);
  const [search, setSearch] = useState("");

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const query = search.trim();
    router.push(query ? `/admin/titles?search=${encodeURIComponent(query)}` : "/admin/titles");
  }

  function handleLogout() {
    logout();
    toast.success("از پنل مدیریت خارج شدید.");
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-40 flex h-18 items-center gap-3 border-b border-border bg-background/82 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMobile} aria-label="باز کردن منوی مدیریت"><Menu /></Button>
      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>
      <form onSubmit={submitSearch} className="relative hidden w-64 md:block">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جست‌وجوی سریع محتوا..." className="h-9 ps-9 text-xs" aria-label="جست‌وجوی مدیریت" />
      </form>
      <ThemeToggle />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative" aria-label="مرکز اعلان‌ها">
            <Bell />
            {notifications.some((item) => item.status === "scheduled") && <span className="absolute end-2 top-2 size-2 rounded-full bg-secondary ring-2 ring-background" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuLabel className="flex items-center justify-between"><span>مرکز اعلان‌ها</span><Badge variant="secondary">{notifications.length}</Badge></DropdownMenuLabel>
          <DropdownMenuSeparator />
          <div className="max-h-80 overflow-y-auto">
            {notifications.slice(0, 5).map((item) => (
              <DropdownMenuItem key={item.id} asChild className="items-start py-3">
                <Link href="/admin/notifications" className="flex flex-col gap-1.5">
                  <span className="flex w-full items-center justify-between gap-2"><span className="font-semibold">{item.title}</span><StatusBadge status={item.status} /></span>
                  <span className="line-clamp-2 text-[11px] leading-5 text-muted">{item.description}</span>
                  <span className="text-[10px] text-muted-2">{formatRelative(item.createdAt)}</span>
                </Link>
              </DropdownMenuItem>
            ))}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild><Link href="/admin/notifications" className="justify-center text-primary">مشاهده همه اعلان‌ها</Link></DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 rounded-full p-1 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="منوی حساب مدیریت">
            <Avatar className="size-8"><AvatarImage src="/images/avatars/avatar-1.svg" alt="" /><AvatarFallback>م</AvatarFallback></Avatar>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel><span className="block text-sm text-foreground">{auth.name || "مدیر پرده"}</span><span className="mt-0.5 block text-[11px] font-normal text-muted">{auth.email || "admin@pardeh.example"}</span></DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild><Link href="/admin/settings"><UserRound /> پروفایل مدیریت</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/admin/settings"><Settings /> تنظیمات پنل</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/" target="_blank"><ExternalLink /> مشاهده سایت</Link></DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout} className="text-danger focus:bg-danger/10 focus:text-danger"><LogOut /> خروج از پنل</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
