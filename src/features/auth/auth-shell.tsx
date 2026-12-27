import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Play, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/shared/logo";

export function AuthShell({ children, title, description }: { children: ReactNode; title: string; description: string }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-black lg:block">
        <Image src="/images/backdrops/backdrop-03.svg" alt="" fill priority sizes="55vw" className="object-cover opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-l from-black/70 to-transparent" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Logo className="[&_span]:text-white" />
          <div className="max-w-lg text-white">
            <Badge className="mb-5 border-white/15 bg-white/10 text-white"><Sparkles className="size-3" /> تجربه سینمایی فارسی</Badge>
            <h2 className="text-balance text-4xl font-black leading-[1.35] xl:text-5xl">هر شب، یک قصه تازه؛ <span className="brand-text">یک پرده بالاتر.</span></h2>
            <p className="mt-5 text-sm leading-8 text-white/65">به هزاران ساعت فیلم و سریال دسترسی داشته باشید. بدون تبلیغ، با کیفیت 4K و تجربه‌ای که برای فارسی‌زبان‌ها ساخته شده است.</p>
            <div className="mt-8 grid gap-3 text-sm text-white/75">
              {["تماشا روی چهار دستگاه هم‌زمان", "دانلود آفلاین و زیرنویس فارسی", "دسترسی زودهنگام به اورجینال‌های پرده"].map((item) => (
                <div key={item} className="flex items-center gap-2.5"><CheckCircle2 className="size-4 text-primary" /> {item}</div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-white/45">
            <span className="flex size-8 items-center justify-center rounded-full border border-white/15"><Play className="size-3 fill-current" /></span>
            <span>تجربه نمایشی · داده‌های این نسخه ساختگی هستند</span>
          </div>
        </div>
      </section>

      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          <Logo className="lg:hidden" />
          <Link href="/" className="ms-auto text-xs font-medium text-muted transition-colors hover:text-primary">بازگشت به صفحه اصلی</Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="mb-8">
            <h1 className="text-3xl font-black tracking-tight">{title}</h1>
            <p className="mt-3 text-sm leading-7 text-muted">{description}</p>
          </div>
          {children}
        </div>
        <p className="mx-auto max-w-md text-center text-[11px] leading-5 text-muted-2">این یک احراز هویت نمایشی در سمت کلاینت است و هیچ رمز یا اطلاعاتی به سروری ارسال نمی‌شود.</p>
      </section>
    </div>
  );
}
