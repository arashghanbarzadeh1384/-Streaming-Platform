"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Clapperboard, ExternalLink, Film, Loader2, Save, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { FormField } from "@/components/admin/form-field";
import { FormSection } from "@/components/admin/form-section";
import { ImageUpload } from "@/components/admin/image-upload";
import { MultiSelectChips } from "@/components/admin/multi-select-chips";
import { useStoreHydrated } from "@/hooks/use-store-hydrated";
import { AGE_RATINGS, DEMO_VIDEO_URL, LANGUAGES, QUALITIES, SUBTITLES } from "@/lib/constants";
import { createId, sleep } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { Title } from "@/types";

const titleSchema = z.object({
  title: z.string().min(2, "عنوان فارسی باید حداقل ۲ کاراکتر باشد."),
  originalTitle: z.string().min(1, "عنوان اصلی را وارد کنید."),
  slug: z.string().min(2, "نامک را وارد کنید.").regex(/^[a-z0-9-]+$/, "نامک فقط می‌تواند شامل حروف کوچک انگلیسی، عدد و خط تیره باشد."),
  type: z.enum(["movie", "series"]),
  description: z.string().min(20, "توضیحات باید حداقل ۲۰ کاراکتر باشد."),
  shortDescription: z.string().min(10, "توضیح کوتاه باید حداقل ۱۰ کاراکتر باشد.").max(180, "توضیح کوتاه حداکثر ۱۸۰ کاراکتر است."),
  poster: z.string().min(1, "پوستر را انتخاب کنید."),
  backdrop: z.string().min(1, "تصویر پس‌زمینه را انتخاب کنید."),
  trailerUrl: z.string().url("نشانی تریلر باید معتبر باشد."),
  releaseDate: z.string().min(1, "تاریخ انتشار را وارد کنید."),
  releaseYear: z.number().min(1900, "سال معتبر نیست.").max(2100, "سال معتبر نیست."),
  runtime: z.number().min(1, "مدت زمان باید حداقل ۱ دقیقه باشد.").max(600, "مدت زمان حداکثر ۶۰۰ دقیقه است."),
  ageRating: z.string().min(1),
  genres: z.array(z.string()).min(1, "حداقل یک ژانر انتخاب کنید."),
  categories: z.array(z.string()).min(1, "حداقل یک دسته‌بندی انتخاب کنید."),
  cast: z.string().min(2, "نام بازیگران را وارد کنید."),
  director: z.string().min(2, "نام کارگردان را وارد کنید."),
  productionCompany: z.string().min(2, "شرکت تولید را وارد کنید."),
  country: z.string().min(2, "کشور تولید را وارد کنید."),
  languages: z.array(z.string()).min(1, "حداقل یک زبان انتخاب کنید."),
  subtitles: z.array(z.string()).min(1, "حداقل یک زیرنویس انتخاب کنید."),
  quality: z.string().min(1),
  status: z.enum(["published", "draft", "scheduled"]),
  featured: z.boolean(),
  exclusive: z.boolean(),
  seoTitle: z.string().min(5, "عنوان سئو باید حداقل ۵ کاراکتر باشد."),
  seoDescription: z.string().min(10, "توضیح سئو باید حداقل ۱۰ کاراکتر باشد.").max(180, "توضیح سئو حداکثر ۱۸۰ کاراکتر است."),
});

type TitleFormValues = z.infer<typeof titleSchema>;

const defaults: TitleFormValues = {
  title: "",
  originalTitle: "",
  slug: "",
  type: "movie",
  description: "",
  shortDescription: "",
  poster: "/images/posters/poster-01.svg",
  backdrop: "/images/backdrops/backdrop-01.svg",
  trailerUrl: DEMO_VIDEO_URL,
  releaseDate: "2026-12-27",
  releaseYear: 2026,
  runtime: 110,
  ageRating: "+12",
  genres: [],
  categories: ["cat-originals"],
  cast: "",
  director: "",
  productionCompany: "پرده استودیو",
  country: "ایران",
  languages: ["فارسی"],
  subtitles: ["فارسی", "انگلیسی"],
  quality: "4K HDR",
  status: "draft",
  featured: false,
  exclusive: false,
  seoTitle: "",
  seoDescription: "",
};

function toForm(item: Title): TitleFormValues {
  return {
    title: item.title,
    originalTitle: item.originalTitle,
    slug: item.slug,
    type: item.type,
    description: item.description,
    shortDescription: item.shortDescription,
    poster: item.poster,
    backdrop: item.backdrop,
    trailerUrl: item.trailerUrl,
    releaseDate: item.releaseDate,
    releaseYear: item.releaseYear,
    runtime: item.runtime,
    ageRating: item.ageRating,
    genres: item.genres,
    categories: item.categories,
    cast: item.cast.join("، "),
    director: item.director,
    productionCompany: item.productionCompany,
    country: item.country,
    languages: item.languages,
    subtitles: item.subtitles,
    quality: item.quality,
    status: item.status,
    featured: item.featured,
    exclusive: item.exclusive,
    seoTitle: item.seoTitle,
    seoDescription: item.seoDescription,
  };
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function TitleForm({ titleId }: { titleId?: string }) {
  const router = useRouter();
  const titles = useAppStore((state) => state.titles);
  const genres = useAppStore((state) => state.genres);
  const categories = useAppStore((state) => state.categories);
  const upsertTitle = useAppStore((state) => state.upsertTitle);
  const existing = titleId ? titles.find((item) => item.id === titleId) : undefined;
  const storeHydrated = useStoreHydrated();
  const hydrated = !titleId || storeHydrated;
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, control, reset, setValue, formState: { errors } } = useForm<TitleFormValues>({
    resolver: zodResolver(titleSchema),
    defaultValues: existing ? toForm(existing) : defaults,
    mode: "onBlur",
  });

  useEffect(() => {
    if (existing) reset(toForm(existing));
  }, [existing, reset]);

  const currentType = useWatch({ control, name: "type" });
  const currentTitle = useWatch({ control, name: "title" });
  const currentOriginalTitle = useWatch({ control, name: "originalTitle" });

  async function onSubmit(values: TitleFormValues) {
    setSaving(true);
    await sleep(550);
    const id = existing?.id ?? createId("t");
    const title: Title = {
      id,
      slug: values.slug,
      title: values.title.trim(),
      originalTitle: values.originalTitle.trim(),
      type: values.type,
      description: values.description.trim(),
      shortDescription: values.shortDescription.trim(),
      poster: values.poster,
      backdrop: values.backdrop,
      trailerUrl: values.trailerUrl,
      releaseDate: values.releaseDate,
      releaseYear: values.releaseYear,
      runtime: values.runtime,
      ageRating: values.ageRating,
      rating: existing?.rating ?? 7.5,
      genres: values.genres,
      categories: values.categories,
      cast: values.cast.split(/[،,]/).map((item) => item.trim()).filter(Boolean),
      director: values.director.trim(),
      creators: existing?.creators ?? [values.director.trim()],
      productionCompany: values.productionCompany.trim(),
      country: values.country.trim(),
      languages: values.languages,
      subtitles: values.subtitles,
      quality: values.quality,
      status: values.status,
      featured: values.featured,
      exclusive: values.exclusive,
      trendingScore: existing?.trendingScore ?? 50,
      popularity: existing?.popularity ?? 70,
      views: existing?.views ?? 0,
      watchHours: existing?.watchHours ?? 0,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      seoTitle: values.seoTitle.trim(),
      seoDescription: values.seoDescription.trim(),
      seasons: values.type === "series" ? (existing?.seasons ?? []) : undefined,
    };
    upsertTitle(title);
    setSaving(false);
    toast.success(existing ? "تغییرات عنوان ذخیره شد." : "عنوان جدید ساخته شد.");
    router.push(values.type === "series" ? `/admin/series/${id}/seasons` : "/admin/titles");
  }

  if (titleId && !hydrated) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-80" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (titleId && !existing) {
    return <EmptyState icon={Film} title="عنوان پیدا نشد" description="ممکن است حذف شده باشد یا شناسه آن معتبر نباشد." action={<Button asChild><Link href="/admin/titles">بازگشت به عنوان‌ها</Link></Button>} />;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <AdminPageHeader
        title={existing ? `ویرایش «${existing.title}»` : "افزودن عنوان جدید"}
        description={existing ? "اطلاعات این عنوان را ویرایش کنید. تغییرات در کاتالوگ نمایشی اعمال می‌شود." : "یک فیلم یا سریال تازه به کاتالوگ پرده اضافه کنید."}
        actions={
          <>
            <Button type="button" variant="secondary" asChild><Link href="/admin/titles"><ArrowRight /> بازگشت</Link></Button>
            {existing && <Button type="button" variant="secondary" asChild><Link href={`/title/${existing.slug}`} target="_blank"><ExternalLink /> پیش‌نمایش عمومی</Link></Button>}
            <Button type="submit" disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <Save />} ذخیره عنوان</Button>
          </>
        }
      />

      {existing?.type === "series" && (
        <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/8 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary"><Clapperboard className="size-5" /></span><div><p className="text-sm font-bold">این عنوان یک سریال است</p><p className="mt-0.5 text-xs text-muted">فصل‌ها و قسمت‌ها را در بخش مدیریت سریال ویرایش کنید.</p></div></div>
          <div className="flex gap-2"><Button type="button" size="sm" variant="secondary" asChild><Link href={`/admin/series/${existing.id}/seasons`}>مدیریت فصل‌ها</Link></Button><Button type="button" size="sm" variant="secondary" asChild><Link href={`/admin/series/${existing.id}/episodes`}>مدیریت قسمت‌ها</Link></Button></div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_330px]">
        <div className="space-y-5">
          <FormSection title="اطلاعات اصلی" description="عنوان، نامک و توضیحات نمایشی اثر">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="عنوان فارسی" htmlFor="title" error={errors.title?.message} required>
                <Input id="title" placeholder="مثلاً: تهران، نیمه‌شب" aria-invalid={Boolean(errors.title)} {...register("title")} />
              </FormField>
              <FormField label="عنوان اصلی" htmlFor="originalTitle" error={errors.originalTitle?.message} required>
                <Input id="originalTitle" dir="ltr" placeholder="Tehran Noir" aria-invalid={Boolean(errors.originalTitle)} {...register("originalTitle")} />
              </FormField>
              <FormField label="نامک (Slug)" htmlFor="slug" error={errors.slug?.message} hint="در نشانی صفحه استفاده می‌شود؛ فقط حروف کوچک انگلیسی، عدد و خط تیره." required>
                <div className="flex gap-2">
                  <Input id="slug" dir="ltr" placeholder="tehran-noir" aria-invalid={Boolean(errors.slug)} {...register("slug")} />
                  <Button type="button" variant="secondary" size="icon" onClick={() => setValue("slug", slugify(currentOriginalTitle), { shouldValidate: true })} aria-label="ساخت خودکار نامک"><Wand2 /></Button>
                </div>
              </FormField>
              <FormField label="نوع محتوا" error={errors.type?.message} required>
                <Controller control={control} name="type" render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="movie">فیلم</SelectItem><SelectItem value="series">سریال</SelectItem></SelectContent></Select>
                )} />
              </FormField>
              <FormField label="توضیح کوتاه" htmlFor="shortDescription" error={errors.shortDescription?.message} hint="حداکثر ۱۸۰ کاراکتر؛ در کارت‌ها و متادیتا استفاده می‌شود." required className="sm:col-span-2">
                <Input id="shortDescription" placeholder="یک جمله جذاب درباره اثر" aria-invalid={Boolean(errors.shortDescription)} {...register("shortDescription")} />
              </FormField>
              <FormField label="توضیحات کامل" htmlFor="description" error={errors.description?.message} required className="sm:col-span-2">
                <Textarea id="description" rows={5} placeholder="خلاصه داستان، حال‌وهوا و ویژگی‌های اثر..." aria-invalid={Boolean(errors.description)} {...register("description")} />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="تصاویر و رسانه" description="پوستر، تصویر پس‌زمینه و تریلر اثر">
            <div className="grid gap-5 md:grid-cols-2">
              <Controller control={control} name="poster" render={({ field }) => <ImageUpload label="پوستر (نسبت ۲:۳)" value={field.value} onChange={field.onChange} aspect="poster" />} />
              <Controller control={control} name="backdrop" render={({ field }) => <ImageUpload label="تصویر پس‌زمینه (نسبت ۱۶:۹)" value={field.value} onChange={field.onChange} aspect="backdrop" />} />
            </div>
            {(errors.poster || errors.backdrop) && <p role="alert" className="mt-2 text-xs text-danger">{errors.poster?.message ?? errors.backdrop?.message}</p>}
            <div className="mt-5">
              <FormField label="نشانی تریلر" htmlFor="trailerUrl" error={errors.trailerUrl?.message} hint="برای دمو می‌توانید همان نشانی ویدیوی نمونه را نگه دارید." required>
                <Input id="trailerUrl" dir="ltr" placeholder="https://..." aria-invalid={Boolean(errors.trailerUrl)} {...register("trailerUrl")} />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="دسته‌بندی و طبقه‌بندی" description="ژانر، دسته‌بندی، رده سنی و کیفیت">
            <div className="space-y-5">
              <FormField label="ژانرها" error={errors.genres?.message} required>
                <Controller control={control} name="genres" render={({ field }) => <MultiSelectChips ariaLabel="ژانرها" options={genres.map((genre) => ({ value: genre.id, label: genre.name }))} value={field.value} onChange={field.onChange} />} />
              </FormField>
              <FormField label="دسته‌بندی‌ها" error={errors.categories?.message} required>
                <Controller control={control} name="categories" render={({ field }) => <MultiSelectChips ariaLabel="دسته‌بندی‌ها" options={categories.map((category) => ({ value: category.id, label: category.name }))} value={field.value} onChange={field.onChange} />} />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="رده سنی" error={errors.ageRating?.message}><Controller control={control} name="ageRating" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{AGE_RATINGS.map((rating) => <SelectItem key={rating} value={rating}>{rating}</SelectItem>)}</SelectContent></Select>} /></FormField>
                <FormField label="کیفیت" error={errors.quality?.message}><Controller control={control} name="quality" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{QUALITIES.map((quality) => <SelectItem key={quality} value={quality}>{quality}</SelectItem>)}</SelectContent></Select>} /></FormField>
                <FormField label="وضعیت انتشار" error={errors.status?.message}><Controller control={control} name="status" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="published">منتشرشده</SelectItem><SelectItem value="draft">پیش‌نویس</SelectItem><SelectItem value="scheduled">زمان‌بندی‌شده</SelectItem></SelectContent></Select>} /></FormField>
              </div>
            </div>
          </FormSection>

          <FormSection title="اطلاعات تولید" description="بازیگران، عوامل و مشخصات فنی">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="بازیگران" htmlFor="cast" error={errors.cast?.message} hint="نام‌ها را با ویرگول جدا کنید." required className="sm:col-span-2">
                <Input id="cast" placeholder="امیرحسین رستمی، هستی مهدوی، کامران اکبری" aria-invalid={Boolean(errors.cast)} {...register("cast")} />
              </FormField>
              <FormField label="کارگردان" htmlFor="director" error={errors.director?.message} required><Input id="director" placeholder="نام کارگردان" aria-invalid={Boolean(errors.director)} {...register("director")} /></FormField>
              <FormField label="شرکت تولید" htmlFor="productionCompany" error={errors.productionCompany?.message} required><Input id="productionCompany" placeholder="پرده استودیو" aria-invalid={Boolean(errors.productionCompany)} {...register("productionCompany")} /></FormField>
              <FormField label="کشور تولید" htmlFor="country" error={errors.country?.message} required><Input id="country" placeholder="ایران" aria-invalid={Boolean(errors.country)} {...register("country")} /></FormField>
              <FormField label="تاریخ انتشار" htmlFor="releaseDate" error={errors.releaseDate?.message} required><Input id="releaseDate" type="date" dir="ltr" aria-invalid={Boolean(errors.releaseDate)} {...register("releaseDate")} /></FormField>
              <FormField label="سال انتشار" htmlFor="releaseYear" error={errors.releaseYear?.message} required><Input id="releaseYear" type="number" dir="ltr" aria-invalid={Boolean(errors.releaseYear)} {...register("releaseYear", { valueAsNumber: true })} /></FormField>
              <FormField label={currentType === "series" ? "مدت تقریبی هر قسمت (دقیقه)" : "مدت زمان (دقیقه)"} htmlFor="runtime" error={errors.runtime?.message} required><Input id="runtime" type="number" dir="ltr" aria-invalid={Boolean(errors.runtime)} {...register("runtime", { valueAsNumber: true })} /></FormField>
              <FormField label="زبان‌ها" error={errors.languages?.message} required className="sm:col-span-2"><Controller control={control} name="languages" render={({ field }) => <MultiSelectChips ariaLabel="زبان‌ها" options={LANGUAGES.map((item) => ({ value: item, label: item }))} value={field.value} onChange={field.onChange} />} /></FormField>
              <FormField label="زیرنویس‌ها" error={errors.subtitles?.message} required className="sm:col-span-2"><Controller control={control} name="subtitles" render={({ field }) => <MultiSelectChips ariaLabel="زیرنویس‌ها" options={SUBTITLES.map((item) => ({ value: item, label: item }))} value={field.value} onChange={field.onChange} />} /></FormField>
            </div>
          </FormSection>

          <FormSection title="سئو و متادیتا" description="عنوان و توضیحی که در موتورهای جست‌وجو و اشتراک‌گذاری نمایش داده می‌شود">
            <div className="space-y-4">
              <FormField label="عنوان سئو" htmlFor="seoTitle" error={errors.seoTitle?.message} hint={`${currentTitle.length + 10} کاراکتر تقریبی · پیشنهاد: ۵۰ تا ۶۰ کاراکتر`} required>
                <Input id="seoTitle" placeholder="نام اثر | تماشای آنلاین در پرده" aria-invalid={Boolean(errors.seoTitle)} {...register("seoTitle")} />
              </FormField>
              <FormField label="توضیح سئو" htmlFor="seoDescription" error={errors.seoDescription?.message} hint="حداکثر ۱۸۰ کاراکتر" required>
                <Textarea id="seoDescription" rows={3} placeholder="توضیح کوتاه برای نتایج جست‌وجو..." aria-invalid={Boolean(errors.seoDescription)} {...register("seoDescription")} />
              </FormField>
            </div>
          </FormSection>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <FormSection title="انتشار و نمایش" description="کنترل وضعیت و جایگاه اثر در صفحه اصلی">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-2/50 p-3">
                <div><p className="flex items-center gap-1.5 text-sm font-semibold"><Sparkles className="size-4 text-primary" /> عنوان ویژه</p><p className="mt-1 text-[11px] leading-5 text-muted">در هیرو و بخش ویژه صفحه اصلی نمایش داده می‌شود.</p></div>
                <Controller control={control} name="featured" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="عنوان ویژه" />} />
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-2/50 p-3">
                <div><p className="text-sm font-semibold">پرده اورجینال</p><p className="mt-1 text-[11px] leading-5 text-muted">نشان تولید اختصاصی پرده را نمایش می‌دهد.</p></div>
                <Controller control={control} name="exclusive" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="پرده اورجینال" />} />
              </div>
            </div>
          </FormSection>
          <div className="rounded-2xl border border-border bg-surface/55 p-5">
            <h2 className="text-sm font-bold">راهنمای سریع</h2>
            <ul className="mt-3 space-y-2 text-xs leading-6 text-muted">
              <li>• برای انتشار در سایت، وضعیت را «منتشرشده» قرار دهید.</li>
              <li>• عنوان‌های ویژه در هیرو صفحه اصلی چرخش می‌کنند.</li>
              <li>• برای سریال‌ها پس از ذخیره، فصل و قسمت اضافه کنید.</li>
              <li>• تصاویر فقط در مرورگر پیش‌نمایش داده می‌شوند.</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-1.5"><Badge variant="secondary">RHF</Badge><Badge variant="secondary">Zod</Badge><Badge variant="secondary">Local Preview</Badge></div>
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <Save />} {existing ? "ذخیره تغییرات" : "ساخت عنوان"}</Button>
        </aside>
      </div>
    </form>
  );
}
