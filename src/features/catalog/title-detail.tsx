"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  Clock3,
  Film,
  Globe2,
  Heart,
  Languages,
  Play,
  Plus,
  Star,
  ThumbsDown,
  ThumbsUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Textarea } from "@/components/ui/input";
import { SectionHeading } from "@/components/shared/section-heading";
import { ContentCarousel } from "@/components/streaming/content-carousel";
import { EpisodeCard } from "@/components/streaming/episode-card";
import { GenreBadge } from "@/components/streaming/genre-badge";
import { Rating } from "@/components/streaming/rating";
import { SeasonSelector } from "@/components/streaming/season-selector";
import { TrailerModal } from "@/components/streaming/trailer-modal";
import { useAppStore } from "@/stores/app-store";
import { CONTENT_TYPE_LABELS } from "@/lib/constants";
import { formatCompact, formatDate, formatDuration, formatNumber, formatRelative } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export function TitleDetail({ slug }: { slug: string }) {
  const allTitles = useAppStore((state) => state.titles);
  const genres = useAppStore((state) => state.genres);
  const users = useAppStore((state) => state.users);
  const reviews = useAppStore((state) => state.reviews);
  const watchlist = useAppStore((state) => state.watchlist);
  const likes = useAppStore((state) => state.likes);
  const progress = useAppStore((state) => state.progress);
  const auth = useAppStore((state) => state.auth);
  const toggleWatchlist = useAppStore((state) => state.toggleWatchlist);
  const setLike = useAppStore((state) => state.setLike);
  const addReview = useAppStore((state) => state.addReview);
  const item = allTitles.find((entry) => entry.slug === slug);
  const [seasonId, setSeasonId] = useState(item?.seasons?.[0]?.id ?? "");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);

  if (!item) {
    return (
      <div className="container-page pt-32 pb-12">
        <EmptyState icon={Film} title="این عنوان پیدا نشد" description="ممکن است حذف شده باشد یا نشانی آن تغییر کرده باشد." action={<Button asChild><Link href="/browse">بازگشت به کاوش</Link></Button>} />
      </div>
    );
  }

  const currentTitle = item;
  const saved = watchlist.includes(item.id);
  const itemGenres = genres.filter((genre) => item.genres.includes(genre.id));
  const activeSeason = item.seasons?.find((season) => season.id === seasonId) ?? item.seasons?.[0];
  const approvedReviews = reviews.filter((review) => review.titleId === item.id && review.status === "approved");
  const related = allTitles
    .filter((entry) => entry.id !== item.id && entry.status === "published")
    .map((entry) => ({ entry, score: entry.genres.filter((genre) => item.genres.includes(genre)).length * 3 + (entry.type === item.type ? 2 : 0) }))
    .sort((a, b) => b.score - a.score || b.entry.rating - a.entry.rating)
    .slice(0, 10)
    .map(({ entry }) => entry);
  const recommended = allTitles
    .filter((entry) => entry.id !== item.id && entry.status === "published" && entry.rating >= 8.3)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 10);
  const likeCount = Math.round(item.views / 100_000) + (likes[item.id] === "like" ? 1 : 0);

  function toggleList() {
    toggleWatchlist(currentTitle.id);
    toast.success(saved ? `«${currentTitle.title}» از لیست شما حذف شد.` : `«${currentTitle.title}» به لیست شما اضافه شد.`);
  }

  function react(value: "like" | "dislike") {
    const active = likes[currentTitle.id] === value;
    setLike(currentTitle.id, value);
    toast.success(active ? "واکنش شما برداشته شد." : value === "like" ? "به این عنوان علاقه‌مند شدید." : "واکنش شما ثبت شد.");
  }

  function submitReview(event: React.FormEvent) {
    event.preventDefault();
    if (reviewText.trim().length < 10) {
      toast.error("نظر باید حداقل ۱۰ کاراکتر باشد.");
      return;
    }
    addReview({ titleId: currentTitle.id, userId: "u-01", rating: reviewRating, text: reviewText.trim() });
    setReviewText("");
    setReviewRating(5);
    setReviewOpen(false);
    toast.success("نظر شما ثبت شد و پس از تأیید نمایش داده می‌شود.");
  }

  return (
    <>
      <section className="relative min-h-[72svh] overflow-hidden bg-black">
        <Image src={item.backdrop} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-l from-black/95 via-black/65 to-black/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/25 to-black/30" />
        <div className="container-page relative flex min-h-[72svh] items-end pb-10 pt-32">
          <div className="grid w-full gap-7 lg:grid-cols-[210px_1fr] lg:items-end">
            <div className="poster-shadow relative hidden aspect-[2/3] w-52 overflow-hidden rounded-2xl border border-white/15 lg:block">
              <Image src={item.poster} alt={`پوستر ${item.title}`} fill sizes="210px" className="object-cover" />
            </div>
            <div className="max-w-3xl text-white">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {item.exclusive && <Badge className="border-primary/40 bg-primary/15 text-primary">✦ پرده اورجینال</Badge>}
                <Badge variant="dark">{CONTENT_TYPE_LABELS[item.type]}</Badge>
                <Badge variant="dark">{item.quality}</Badge>
                <Badge variant="dark">{item.ageRating}</Badge>
              </div>
              <p className="text-xs font-semibold tracking-[0.18em] text-primary">{item.originalTitle.toUpperCase()}</p>
              <h1 className="mt-2 text-4xl font-black leading-tight tracking-tight sm:text-6xl">{item.title}</h1>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/75">
                <Rating value={item.rating} className="text-white" showSource />
                <span>{formatNumber(item.releaseYear)}</span>
                <span>{item.type === "series" ? `${formatNumber(item.seasons?.length ?? 1)} فصل · ${formatNumber(item.seasons?.reduce((sum, season) => sum + season.episodes.length, 0) ?? 0)} قسمت` : formatDuration(item.runtime)}</span>
                <span>{formatCompact(item.views)} بازدید نمایشی</span>
              </div>
              <p className="mt-5 max-w-2xl text-pretty text-sm leading-8 text-white/75 sm:text-base">{item.description}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {itemGenres.map((genre) => <GenreBadge key={genre.id} id={genre.id} name={genre.name} variant="dark" />)}
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Button asChild size="lg"><Link href={`/watch/${item.id}`}><Play className="fill-current" /> {item.type === "series" ? "پخش قسمت اول" : "تماشای فیلم"}</Link></Button>
                <TrailerModal title={item.title} src={item.trailerUrl} />
                <Button variant="glass" size="lg" onClick={toggleList}>{saved ? <Check className="text-primary" /> : <Plus />} {saved ? "در لیست من" : "افزودن به لیست"}</Button>
                <div className="flex items-center rounded-lg border border-white/15 bg-black/35 backdrop-blur-md">
                  <Button variant="ghost" size="icon" onClick={() => react("like")} className={cn("rounded-e-none text-white/75 hover:bg-white/10 hover:text-white", likes[item.id] === "like" && "text-primary")} aria-label="پسندیدن"><ThumbsUp /></Button>
                  <span className="px-1 text-[11px] text-white/55">{formatNumber(likeCount)}</span>
                  <Button variant="ghost" size="icon" onClick={() => react("dislike")} className={cn("rounded-s-none text-white/75 hover:bg-white/10 hover:text-white", likes[item.id] === "dislike" && "text-secondary")} aria-label="نپسندیدن"><ThumbsDown /></Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page space-y-14 pb-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-10">
            {item.type === "series" && activeSeason && (
              <section>
                <SectionHeading title="قسمت‌ها" subtitle={`${formatNumber(activeSeason.episodes.length)} قسمت در فصل ${formatNumber(activeSeason.number)}`} />
                <SeasonSelector seasons={item.seasons ?? []} value={activeSeason.id} onChange={setSeasonId} />
                <div className="mt-5 grid gap-3">
                  {activeSeason.episodes.map((episode) => {
                    const episodeProgress = progress.find((entry) => entry.episodeId === episode.id);
                    return <EpisodeCard key={episode.id} title={item} episode={episode} progress={episodeProgress ? Math.round((episodeProgress.progressSeconds / Math.max(1, episodeProgress.durationSeconds)) * 100) : undefined} />;
                  })}
                </div>
              </section>
            )}

            <section>
              <SectionHeading title="درباره این اثر" subtitle="جزئیات تولید و اطلاعات نمایشی" />
              <div className="grid gap-x-8 gap-y-5 rounded-2xl border border-border bg-surface/50 p-5 sm:grid-cols-2 sm:p-6">
                <InfoRow icon={Film} label="کارگردان" value={item.director} />
                <InfoRow icon={Users} label="سازندگان" value={item.creators.join("، ")} />
                <InfoRow icon={Users} label="بازیگران" value={item.cast.join("، ")} />
                <InfoRow icon={Globe2} label="کشور / شرکت تولید" value={`${item.country} · ${item.productionCompany}`} />
                <InfoRow icon={Clock3} label="تاریخ انتشار" value={formatDate(item.releaseDate, "d MMMM yyyy")} />
                <InfoRow icon={Languages} label="زبان‌ها" value={item.languages.join("، ")} />
                <InfoRow icon={Languages} label="زیرنویس‌ها" value={item.subtitles.join("، ")} />
                <InfoRow icon={Film} label="کیفیت / رده سنی" value={`${item.quality} · ${item.ageRating}`} />
              </div>
              <p className="mt-4 text-xs leading-6 text-muted-2">اطلاعات این صفحه، از جمله امتیاز و آمار بازدید، داده نمایشی نمونه است و از سرویس واقعی محتوا دریافت نشده است.</p>
            </section>

            <section>
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold sm:text-2xl">نظرات کاربران</h2>
                  <p className="mt-1 text-sm text-muted">{formatNumber(approvedReviews.length)} نظر تأییدشده</p>
                </div>
                <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
                  <DialogTrigger asChild><Button variant="secondary"><Star /> ثبت نظر</Button></DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>نظر شما درباره {item.title}</DialogTitle>
                      <DialogDescription>نظر شما پس از بررسی تیم مدیریت نمایش داده می‌شود.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitReview} className="space-y-5">
                      <div>
                        <p className="mb-2 text-sm font-medium">امتیاز شما</p>
                        <div className="flex gap-1" role="radiogroup" aria-label="امتیاز">
                          {[1, 2, 3, 4, 5].map((value) => (
                            <button key={value} type="button" role="radio" aria-checked={reviewRating === value} onClick={() => setReviewRating(value)} className="rounded-md p-1.5 text-muted transition-colors hover:text-primary" aria-label={`${value} ستاره`}>
                              <Star className={cn("size-6", value <= reviewRating && "fill-primary text-primary")} />
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label htmlFor="review-text" className="mb-2 block text-sm font-medium">متن نظر</label>
                        <Textarea id="review-text" value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder="تجربه تماشای خود را بنویسید..." rows={5} />
                        <p className="mt-1.5 text-[11px] text-muted">حداقل ۱۰ کاراکتر · {formatNumber(reviewText.length)} کاراکتر</p>
                      </div>
                      <DialogFooter>
                        <Button type="button" variant="secondary" onClick={() => setReviewOpen(false)}>انصراف</Button>
                        <Button type="submit">ثبت نظر</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              {approvedReviews.length === 0 ? (
                <EmptyState icon={Heart} title="هنوز نظری ثبت نشده" description="اولین نفری باشید که تجربه تماشای این اثر را با دیگران به اشتراک می‌گذارد." />
              ) : (
                <div className="grid gap-3">
                  {approvedReviews.map((review) => {
                    const user = users.find((entry) => entry.id === review.userId);
                    return (
                      <article key={review.id} className="rounded-2xl border border-border bg-surface/50 p-5">
                        <div className="flex items-start gap-3">
                          <Avatar className="size-10"><AvatarImage src={user?.avatar} alt="" /><AvatarFallback>{user?.name.slice(0, 1) ?? "ک"}</AvatarFallback></Avatar>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold">{user?.name ?? "کاربر پرده"}</p>
                                <p className="mt-0.5 text-[11px] text-muted">{formatRelative(review.createdAt)}</p>
                              </div>
                              <div className="flex gap-0.5" aria-label={`امتیاز ${review.rating} از ۵`}>
                                {[1, 2, 3, 4, 5].map((value) => <Star key={value} className={cn("size-3.5", value <= review.rating ? "fill-primary text-primary" : "text-muted-2")} />)}
                              </div>
                            </div>
                            <p className="mt-3 text-sm leading-7 text-muted">{review.text}</p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
              {auth.isAuthenticated && <p className="mt-4 text-[11px] text-muted-2">نظرات شما در پنل مدیریت قابل بررسی هستند.</p>}
            </section>
          </div>

          <aside className="space-y-5 lg:pt-2">
            <div className="rounded-2xl border border-border bg-surface/60 p-5">
              <h2 className="text-base font-bold">اطلاعات سریع</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <QuickRow label="نوع" value={CONTENT_TYPE_LABELS[item.type]} />
                <QuickRow label="سال انتشار" value={formatNumber(item.releaseYear)} />
                <QuickRow label="مدت" value={item.type === "series" ? `${formatNumber(item.seasons?.reduce((sum, season) => sum + season.episodes.length, 0) ?? 0)} قسمت` : formatDuration(item.runtime)} />
                <QuickRow label="رده سنی" value={item.ageRating} />
                <QuickRow label="کیفیت" value={item.quality} />
                <QuickRow label="امتیاز نمایشی" value={`${formatNumber(item.rating)} از ۱۰`} />
              </dl>
            </div>
            <div className="rounded-2xl border border-primary/20 bg-primary/8 p-5">
              <h2 className="flex items-center gap-2 text-base font-bold"><Heart className="size-4 text-primary" /> این اثر را دوست دارید؟</h2>
              <p className="mt-2 text-sm leading-6 text-muted">با افزودن به لیست، تماشای آن را برای بعد ذخیره کنید و پیشنهادهای دقیق‌تری بگیرید.</p>
              <Button variant={saved ? "secondary" : "default"} className="mt-4 w-full" onClick={toggleList}>{saved ? <Check /> : <Plus />} {saved ? "در لیست من" : "افزودن به لیست من"}</Button>
            </div>
          </aside>
        </div>

        <ContentCarousel title="آثار مشابه" subtitle="بر اساس ژانر و حال‌وهوای این اثر" items={related} />
        <ContentCarousel title="پیشنهادهای تحسین‌شده" subtitle="آثاری با بالاترین امتیاز نمایشی" items={recommended} />
      </div>
    </>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
      <div className="min-w-0">
        <dt className="text-[11px] text-muted-2">{label}</dt>
        <dd className="mt-0.5 text-sm leading-6 text-foreground/90">{value}</dd>
      </div>
    </div>
  );
}

function QuickRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
