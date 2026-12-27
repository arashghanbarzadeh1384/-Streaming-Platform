"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Clock3,
  Crown,
  LayoutDashboard,
  ListVideo,
  LogIn,
  LogOut,
  Menu,
  Search,
  Settings2,
  UserRound,
} from "lucide-react";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { SearchDialog } from "@/components/streaming/search-dialog";
import { publicNavigation } from "@/config/site";
import { useAppStore } from "@/stores/app-store";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const auth = useAppStore((state) => state.auth);
  const profiles = useAppStore((state) => state.profiles);
  const currentProfileId = useAppStore((state) => state.currentProfileId);
  const setProfile = useAppStore((state) => state.setProfile);
  const logout = useAppStore((state) => state.logout);
  const watchlistCount = useAppStore((state) => state.watchlist.length);
  const currentProfile =
    profiles.find((profile) => profile.id === currentProfileId) ?? profiles[0];
  const transparent = pathname === "/" && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleLogout() {
    logout();
    toast.success("از حساب خارج شدید.");
    router.push("/login");
  }

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          transparent
            ? "bg-gradient-to-b from-black/75 via-black/25 to-transparent"
            : "border-b border-border bg-background/82 backdrop-blur-xl",
        )}
      >
        <div className="container-page flex h-18 items-center gap-5">
          <Logo />
          <nav
            className="hidden items-center gap-1 lg:flex"
            aria-label="ناوبری اصلی"
          >
            {publicNavigation.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "text-foreground"
                      : "text-white/65 hover:text-white",
                    transparent ? "" : "text-muted hover:text-foreground",
                  )}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full brand-gradient" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="ms-auto flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              aria-label="جست‌وجو"
              className={
                transparent
                  ? "text-white/80 hover:bg-white/10 hover:text-white"
                  : ""
              }
            >
              <Search />
            </Button>
            <ThemeToggle
              className={cn(
                "hidden sm:inline-flex",
                transparent &&
                  "text-white/80 hover:bg-white/10 hover:text-white",
              )}
            />
            <Button
              variant="ghost"
              size="icon"
              asChild
              className={cn(
                "relative hidden sm:inline-flex",
                transparent &&
                  "text-white/80 hover:bg-white/10 hover:text-white",
              )}
            >
              <Link
                href="/my-list"
                aria-label={`لیست من، ${watchlistCount} عنوان`}
              >
                <Bell />
                {watchlistCount > 0 && (
                  <span className="absolute end-2 top-2 size-2 rounded-full bg-secondary ring-2 ring-background" />
                )}
              </Link>
            </Button>

            {auth.isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className={cn(
                      "ms-1 flex items-center gap-2 rounded-full p-1 pe-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      transparent ? "hover:bg-white/10" : "hover:bg-surface-2",
                    )}
                  >
                    <Avatar className="size-8 border-white/20">
                      <AvatarImage src={currentProfile?.avatar} alt="" />
                      <AvatarFallback>
                        {currentProfile?.name?.slice(0, 1) ?? "پ"}
                      </AvatarFallback>
                    </Avatar>
                    <ChevronDown
                      className={cn(
                        "size-3.5",
                        transparent ? "text-white/70" : "text-muted",
                      )}
                    />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel>
                    <span className="block text-sm text-foreground">
                      {auth.name}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-normal text-muted">
                      {auth.email}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>پروفایل‌ها</DropdownMenuLabel>
                  <DropdownMenuGroup>
                    {profiles.map((profile) => (
                      <DropdownMenuItem
                        key={profile.id}
                        onClick={() => {
                          setProfile(profile.id);
                          toast.success(`پروفایل «${profile.name}» فعال شد.`);
                        }}
                      >
                        <Avatar className="size-6">
                          <AvatarImage src={profile.avatar} alt="" />
                          <AvatarFallback>
                            {profile.name.slice(0, 1)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="flex-1">{profile.name}</span>
                        {profile.id === currentProfileId && (
                          <Badge variant="default" className="text-[9px]">
                            فعال
                          </Badge>
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild>
                      <Link href="/profile">
                        <UserRound /> مدیریت پروفایل
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/my-list">
                        <ListVideo /> لیست من
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/continue-watching">
                        <Clock3 /> ادامه تماشا
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/plans">
                        <Crown /> اشتراک من
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/admin">
                        <LayoutDashboard /> پنل مدیریت
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-danger focus:bg-danger/10 focus:text-danger"
                  >
                    <LogOut /> خروج از حساب
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                asChild
                size="sm"
                variant={transparent ? "glass" : "default"}
                className="hidden sm:inline-flex"
              >
                <Link href="/login">
                  <LogIn /> ورود
                </Link>
              </Button>
            )}

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "lg:hidden",
                    transparent && "text-white hover:bg-white/10",
                  )}
                  aria-label="باز کردن منو"
                >
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>
                    <Logo />
                  </SheetTitle>
                  <SheetDescription>
                    دنیای قصه‌ها، یک پرده بالاتر
                  </SheetDescription>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto p-4">
                  <nav className="grid gap-1" aria-label="ناوبری موبایل">
                    {publicNavigation.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl px-4 py-3 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </nav>
                  <div className="my-4 h-px bg-border" />
                  <div className="grid gap-1">
                    <Link
                      href="/continue-watching"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted hover:bg-surface-2 hover:text-foreground"
                    >
                      <Clock3 className="size-4" /> ادامه تماشا
                    </Link>
                    <Link
                      href="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted hover:bg-surface-2 hover:text-foreground"
                    >
                      <Settings2 className="size-4" /> پروفایل و تنظیمات
                    </Link>
                    <Link
                      href="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted hover:bg-surface-2 hover:text-foreground"
                    >
                      <LayoutDashboard className="size-4" /> پنل مدیریت
                    </Link>
                  </div>
                  <Button
                    className="mt-5 w-full"
                    onClick={() => {
                      setMobileOpen(false);
                      setSearchOpen(true);
                    }}
                  >
                    <Search /> جست‌وجو
                  </Button>
                  {auth.isAuthenticated ? (
                    <Button
                      variant="secondary"
                      className="mt-2 w-full"
                      onClick={() => {
                        setMobileOpen(false);
                        handleLogout();
                      }}
                    >
                      <LogOut /> خروج از حساب
                    </Button>
                  ) : (
                    <Button asChild className="mt-2 w-full">
                      <Link href="/login" onClick={() => setMobileOpen(false)}>
                        <LogIn /> ورود به پرده
                      </Link>
                    </Button>
                  )}
                </div>
                <div className="border-t border-border p-4 text-xs text-muted">
                  نسخه نمایشی · همه داده‌ها محلی هستند
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
