"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Camera, Clapperboard, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/shared/logo";
import { siteConfig } from "@/config/site";

const footerLinks = [
  {
    title: "کاوش",
    links: [
      { label: "همه فیلم‌ها", href: "/browse?type=movie" },
      { label: "همه سریال‌ها", href: "/browse?type=series" },
      { label: "داغ‌ترین‌ها", href: "/browse?sort=popular" },
      { label: "تازه‌ها", href: "/browse?sort=newest" },
    ],
  },
  {
    title: "حساب من",
    links: [
      { label: "لیست من", href: "/my-list" },
      { label: "ادامه تماشا", href: "/continue-watching" },
      { label: "پروفایل‌ها", href: "/profiles" },
      { label: "اشتراک‌ها", href: "/plans" },
    ],
  },
  {
    title: "پرده",
    links: [
      { label: "درباره ما", href: "/plans" },
      { label: "پنل مدیریت", href: "/admin" },
      { label: "ورود", href: "/login" },
      { label: "ثبت‌نام", href: "/register" },
    ],
  },
];

export function SiteFooter() {
  const [email, setEmail] = useState("");
  function subscribe(event: React.FormEvent) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("یک ایمیل معتبر وارد کنید.");
      return;
    }
    toast.success("عضویت شما در خبرنامه ثبت شد.");
    setEmail("");
  }

  return (
    <footer className="mt-24 border-t border-border bg-background-elevated">
      <div className="container-page py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-7 text-muted">
              {siteConfig.description}
            </p>
            <form onSubmit={subscribe} className="mt-6 flex max-w-sm gap-2">
              <Input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ایمیل برای خبرنامه"
                aria-label="ایمیل خبرنامه"
              />
              <Button type="submit" size="icon" aria-label="عضویت در خبرنامه">
                <ArrowLeft />
              </Button>
            </form>
            <p className="mt-2 text-[11px] text-muted-2">
              هفته‌ای یک ایمیل، بدون اسپم. هر زمان بخواهید لغو کنید.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {footerLinks.map((group) => (
              <div key={group.title}>
                <h3 className="mb-4 text-sm font-bold">{group.title}</h3>
                <ul className="space-y-3">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted transition-colors hover:text-primary"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © ۲۰۲۶ پرده. تجربه‌ای نمایشی برای نمونه محصول. تمامی داده‌ها و
            تصاویر ساختگی هستند.
          </p>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" asChild>
              <a href="mailto:hello@pardeh.example" aria-label="ایمیل">
                <Mail />
              </a>
            </Button>
            <Button variant="ghost" size="icon-sm" asChild>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="اینستاگرام"
              >
                <Camera />
              </a>
            </Button>
            <Button variant="ghost" size="icon-sm" asChild>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="یوتیوب"
              >
                <Clapperboard />
              </a>
            </Button>
            <Button variant="ghost" size="icon-sm" asChild>
              <a
                href="https://t.me"
                target="_blank"
                rel="noreferrer"
                aria-label="تلگرام"
              >
                <Send />
              </a>
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
}
