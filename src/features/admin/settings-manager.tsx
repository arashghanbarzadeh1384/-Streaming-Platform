"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, CloudDownload, Globe2, MoonStar, Palette, RotateCcw, Save, Search, Settings2, ShieldCheck, SlidersHorizontal, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CatalogSourceCard } from "@/components/admin/catalog-source-card";
import { FormField } from "@/components/admin/form-field";
import { FormSection } from "@/components/admin/form-section";
import { defaultSettings } from "@/data/mock/admin";
import { useStoreHydrated } from "@/hooks/use-store-hydrated";
import { QUALITIES } from "@/lib/constants";
import { useAppStore } from "@/stores/app-store";
import type { AdminSettings } from "@/types";

function normalizeSettings(settings: AdminSettings): AdminSettings {
  return {
    ...defaultSettings,
    ...settings,
    homepageSections: settings.homepageSections ?? defaultSettings.homepageSections,
    notifications: settings.notifications ?? defaultSettings.notifications,
  };
}

export function SettingsManager() {
  const hydrated = useStoreHydrated();
  const settings = useAppStore((state) => state.settings);

  if (!hydrated) {
    return <div className="space-y-5"><Skeleton className="h-16 w-80" /><Skeleton className="h-11 w-full max-w-2xl" /><Skeleton className="h-96 w-full" /></div>;
  }

  return <SettingsForm initialSettings={normalizeSettings(settings)} />;
}

function SettingsForm({ initialSettings }: { initialSettings: AdminSettings }) {
  const updateSettings = useAppStore((state) => state.updateSettings);
  const updateAdminProfile = useAppStore((state) => state.updateAdminProfile);
  const resetDemoData = useAppStore((state) => state.resetDemoData);
  const [draft, setDraft] = useState<AdminSettings>(initialSettings);

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.homepageSections.length) return;
    const sections = [...draft.homepageSections];
    [sections[index], sections[target]] = [sections[target], sections[index]];
    setDraft({ ...draft, homepageSections: sections });
  }

  function save() {
    if (draft.brandName.trim().length < 2) return toast.error("نام برند باید حداقل ۲ کاراکتر باشد.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.supportEmail)) return toast.error("ایمیل پشتیبانی معتبر نیست.");
    if (draft.seoTitle.trim().length < 10) return toast.error("عنوان سئو باید حداقل ۱۰ کاراکتر باشد.");
    if (draft.seoDescription.trim().length < 30) return toast.error("توضیح سئو باید حداقل ۳۰ کاراکتر باشد.");
    if (draft.adminName.trim().length < 3) return toast.error("نام مدیر باید حداقل ۳ کاراکتر باشد.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.adminEmail)) return toast.error("ایمیل مدیر معتبر نیست.");

    updateSettings(draft);
    updateAdminProfile(draft.adminName.trim(), draft.adminEmail.trim());
    toast.success("تنظیمات پنل ذخیره شد.");
  }

  function reset() {
    resetDemoData();
    setDraft(normalizeSettings(defaultSettings));
    toast.success("همه داده‌های نمایشی به حالت اولیه بازگشتند.");
  }

  return (
    <div>
      <AdminPageHeader
        title="تنظیمات پنل مدیریت"
        description="پیکربندی برند، نمایش، سئو، پخش، اعلان‌ها و حساب مدیر را مدیریت کنید. تغییرات در حافظه مرورگر ذخیره می‌شوند."
        actions={
          <>
            <ConfirmDialog
              trigger={<Button variant="secondary"><RotateCcw /> بازنشانی داده‌ها</Button>}
              title="بازنشانی کامل داده‌های نمایشی؟"
              description="همه تغییرات محتوا، کاربران، نظرات، تنظیمات، لیست تماشا و پیشرفت پخش به حالت اولیه برمی‌گردد."
              confirmLabel="بازنشانی کامل"
              onConfirm={reset}
            />
            <Button onClick={save}><Save /> ذخیره تنظیمات</Button>
          </>
        }
      />

      <Tabs defaultValue="general">
        <TabsList className="h-auto w-full justify-start overflow-x-auto p-1 sm:w-auto">
          <TabsTrigger value="source"><CloudDownload /> منبع کاتالوگ</TabsTrigger>
          <TabsTrigger value="general"><Settings2 /> عمومی</TabsTrigger>
          <TabsTrigger value="appearance"><Palette /> ظاهر و صفحه اصلی</TabsTrigger>
          <TabsTrigger value="seo"><Search /> سئو</TabsTrigger>
          <TabsTrigger value="playback"><SlidersHorizontal /> پخش</TabsTrigger>
          <TabsTrigger value="notifications"><Globe2 /> اعلان‌ها</TabsTrigger>
          <TabsTrigger value="admin"><UserRound /> حساب مدیر</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            <FormSection title="هویت برند" description="نام، شعار و اطلاعات تماس نمایشی پلتفرم">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="نام برند" htmlFor="settings-brand" required>
                  <Input id="settings-brand" value={draft.brandName} onChange={(event) => setDraft({ ...draft, brandName: event.target.value })} />
                </FormField>
                <FormField label="ایمیل پشتیبانی" htmlFor="settings-email" required>
                  <Input id="settings-email" type="email" dir="ltr" value={draft.supportEmail} onChange={(event) => setDraft({ ...draft, supportEmail: event.target.value })} />
                </FormField>
                <FormField label="شعار برند" htmlFor="settings-tagline" className="sm:col-span-2" hint="در متادیتا و بخش‌های برندینگ استفاده می‌شود.">
                  <Input id="settings-tagline" value={draft.tagline} onChange={(event) => setDraft({ ...draft, tagline: event.target.value })} />
                </FormField>
              </div>
            </FormSection>

            <FormSection title="زبان پیش‌فرض" description="ساختار ترجمه برای توسعه آینده آماده است">
              <FormField label="زبان رابط کاربری" htmlFor="settings-language">
                <Select value={draft.defaultLanguage} onValueChange={(value) => setDraft({ ...draft, defaultLanguage: value as AdminSettings["defaultLanguage"] })}>
                  <SelectTrigger id="settings-language"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fa">فارسی (RTL)</SelectItem>
                    <SelectItem value="en">English (LTR) — آماده توسعه</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              <div className="mt-4 rounded-xl border border-border bg-surface-2/50 p-4 text-xs leading-6 text-muted">
                نسخه فعلی به‌صورت کامل فارسی و راست‌به‌چپ است. کلیدهای ترجمه و ساختار جهت‌دار برای افزودن زبان دوم در آینده آماده‌اند.
              </div>
            </FormSection>
          </div>
        </TabsContent>

        <TabsContent value="source">
          <CatalogSourceCard />
        </TabsContent>

        <TabsContent value="appearance">
          <div className="grid gap-5 xl:grid-cols-[1fr_1.35fr]">
            <FormSection title="تم پیش‌فرض" description="حالت نمایش رنگی پنل و سایت">
              <div className="flex items-center justify-between rounded-xl border border-border bg-surface-2/50 p-4">
                <div><p className="text-sm font-semibold">تغییر سریع تم</p><p className="mt-1 text-xs text-muted">تم فعلی را بین تیره و روشن جابه‌جا کنید.</p></div>
                <ThemeToggle />
              </div>
              <FormField label="تم پیش‌فرض محصول" htmlFor="settings-theme" className="mt-4">
                <Select value={draft.defaultTheme} onValueChange={(value) => setDraft({ ...draft, defaultTheme: value as AdminSettings["defaultTheme"] })}>
                  <SelectTrigger id="settings-theme"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dark">تیره سینمایی</SelectItem>
                    <SelectItem value="light">روشن</SelectItem>
                    <SelectItem value="system">هماهنگ با سیستم</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/8 p-3 text-xs text-muted">
                <MoonStar className="size-4 shrink-0 text-primary" /> تجربه پیش‌فرض محصول تیره است؛ تم روشن برای پنل مدیریت و دسترس‌پذیری نیز پشتیبانی می‌شود.
              </div>
            </FormSection>

            <FormSection title="مدیریت بخش‌های صفحه اصلی" description="ترتیب و نمایش بخش‌ها را کنترل کنید">
              <div className="space-y-2">
                {draft.homepageSections.map((section, index) => (
                  <div key={section.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/45 p-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-xs font-bold text-muted">{index + 1}</span>
                    <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{section.label}</p><p className="mt-0.5 text-[10px] text-muted-2" dir="ltr">{section.id}</p></div>
                    <div className="flex gap-0.5">
                      <Button variant="ghost" size="icon-sm" onClick={() => moveSection(index, -1)} disabled={index === 0} aria-label="انتقال به بالا"><ArrowUp /></Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => moveSection(index, 1)} disabled={index === draft.homepageSections.length - 1} aria-label="انتقال به پایین"><ArrowDown /></Button>
                    </div>
                    <Switch checked={section.visible} onCheckedChange={(checked) => setDraft({ ...draft, homepageSections: draft.homepageSections.map((item) => item.id === section.id ? { ...item, visible: checked } : item) })} aria-label={`نمایش بخش ${section.label}`} />
                  </div>
                ))}
              </div>
            </FormSection>
          </div>
        </TabsContent>

        <TabsContent value="seo">
          <FormSection title="تنظیمات سئو" description="عنوان و توضیح متادیتای صفحات عمومی">
            <div className="grid gap-4">
              <FormField label="عنوان سئو" htmlFor="settings-seo-title" required hint="عنوان اصلی صفحه در نتایج جست‌وجو">
                <Input id="settings-seo-title" value={draft.seoTitle} onChange={(event) => setDraft({ ...draft, seoTitle: event.target.value })} />
              </FormField>
              <FormField label="توضیح سئو" htmlFor="settings-seo-description" required hint="توضیح متا برای موتورهای جست‌وجو">
                <Textarea id="settings-seo-description" rows={4} value={draft.seoDescription} onChange={(event) => setDraft({ ...draft, seoDescription: event.target.value })} />
              </FormField>
            </div>
          </FormSection>
        </TabsContent>

        <TabsContent value="playback">
          <FormSection title="ترجیحات پخش" description="تنظیمات پیش‌فرض تجربه تماشا برای کاربران">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="کیفیت پیش‌فرض" htmlFor="settings-quality">
                <Select value={draft.defaultQuality} onValueChange={(value) => setDraft({ ...draft, defaultQuality: value })}>
                  <SelectTrigger id="settings-quality"><SelectValue /></SelectTrigger>
                  <SelectContent>{QUALITIES.map((quality) => <SelectItem key={quality} value={quality}>{quality}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <div className="space-y-3 rounded-xl border border-border bg-surface-2/45 p-4">
                <div className="flex items-center justify-between gap-3"><div><p className="text-sm font-medium">پخش خودکار قسمت بعد</p><p className="mt-0.5 text-[11px] text-muted">پیش‌فرض برای پروفایل‌های جدید</p></div><Switch checked={draft.autoplay} onCheckedChange={(checked) => setDraft({ ...draft, autoplay: checked })} aria-label="پخش خودکار" /></div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3"><div><p className="text-sm font-medium">نمایش زیرنویس</p><p className="mt-0.5 text-[11px] text-muted">در صورت وجود زیرنویس فارسی</p></div><Switch checked={draft.subtitles} onCheckedChange={(checked) => setDraft({ ...draft, subtitles: checked })} aria-label="نمایش زیرنویس" /></div>
              </div>
            </div>
          </FormSection>
        </TabsContent>

        <TabsContent value="notifications">
          <FormSection title="اعلان‌های سیستم" description="کانال‌های پیش‌فرض اطلاع‌رسانی محصول">
            <div className="grid gap-3 sm:grid-cols-3">
              {([
                ["email", "ایمیل", "خبرنامه و اعلان‌های حساب"],
                ["push", "اعلان مرورگر", "یادآوری پخش و محتوای جدید"],
                ["product", "اعلان داخل محصول", "پیام‌های زنده در پنل کاربر"],
              ] as const).map(([key, label, description]) => (
                <div key={key} className="rounded-xl border border-border bg-surface-2/45 p-4">
                  <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">{label}</p><Switch checked={draft.notifications[key]} onCheckedChange={(checked) => setDraft({ ...draft, notifications: { ...draft.notifications, [key]: checked } })} aria-label={label} /></div>
                  <p className="mt-2 text-[11px] leading-5 text-muted">{description}</p>
                </div>
              ))}
            </div>
          </FormSection>
        </TabsContent>

        <TabsContent value="admin">
          <FormSection title="پروفایل مدیر" description="اطلاعات نمایشی حساب مدیر پنل">
            <div className="grid gap-5 md:grid-cols-[auto_1fr] md:items-start">
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface-2/45 p-5">
                <Avatar className="size-20 border-2 border-primary/30"><AvatarImage src="/images/avatars/avatar-1.svg" alt="" /><AvatarFallback>م</AvatarFallback></Avatar>
                <Badge><ShieldCheck /> مدیر ارشد</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="نام نمایشی" htmlFor="settings-admin-name" required>
                  <Input id="settings-admin-name" value={draft.adminName} onChange={(event) => setDraft({ ...draft, adminName: event.target.value })} />
                </FormField>
                <FormField label="ایمیل مدیر" htmlFor="settings-admin-email" required>
                  <Input id="settings-admin-email" type="email" dir="ltr" value={draft.adminEmail} onChange={(event) => setDraft({ ...draft, adminEmail: event.target.value })} />
                </FormField>
                <div className="rounded-xl border border-border bg-surface-2/45 p-4 text-xs leading-6 text-muted sm:col-span-2">
                  نقش مدیر در این نسخه نمایشی فقط در حافظه مرورگر نگهداری می‌شود و احراز هویت واقعی یا کنترل دسترسی سمت سرور وجود ندارد. برای ورود نمایشی با نقش مدیر، از ایمیلی شامل عبارت <span dir="ltr" className="font-medium text-foreground">admin</span> استفاده کنید.
                </div>
              </div>
            </div>
          </FormSection>
        </TabsContent>
      </Tabs>
    </div>
  );
}
