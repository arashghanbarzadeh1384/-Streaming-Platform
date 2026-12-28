"use client";

import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, ArrowLeft, Clock3, Film, ListVideo, Play, Star, Users, WalletCards } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ChartCard } from "@/components/admin/chart-card";
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { recentActivity, userGrowth, watchTrend } from "@/data/mock/admin";
import { useAppStore } from "@/stores/app-store";
import { formatCompact, formatDate, formatNumber } from "@/lib/formatters";

const tooltipStyle = {
  background: "var(--surface-3)",
  border: "1px solid var(--border-strong)",
  borderRadius: "12px",
  fontFamily: "var(--font-vazirmatn)",
  fontSize: "12px",
};

export function AdminOverviewContent() {
  const titles = useAppStore((state) => state.titles);
  const users = useAppStore((state) => state.users);
  const subscriptions = useAppStore((state) => state.subscriptions);
  const genres = useAppStore((state) => state.genres);
  const reviews = useAppStore((state) => state.reviews);
  const movies = titles.filter((title) => title.type === "movie");
  const series = titles.filter((title) => title.type === "series");
  const episodes = series.reduce((sum, title) => sum + (title.seasons?.reduce((total, season) => total + season.episodes.length, 0) ?? 0), 0);
  const activeSubscriptions = subscriptions.filter((subscription) => subscription.status === "active" || subscription.status === "trial").length;
  const totalWatchHours = titles.reduce((sum, title) => sum + title.watchHours, 0);
  const topTitles = [...titles].sort((a, b) => b.views - a.views).slice(0, 6);
  const genreStats = genres
    .map((genre) => ({
      name: genre.name,
      value: titles.filter((title) => title.genres.includes(genre.id)).reduce((sum, title) => sum + title.views, 0),
      color: genre.color,
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
  const recentUploads = [...titles].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const pendingReviews = reviews.filter((review) => review.status === "pending").length;

  return (
    <div>
      <AdminPageHeader
        title="داشبورد مدیریت"
        description="تصویر زنده‌ای از محتوا، مخاطبان و عملکرد پلتفرم. همه اعداد از داده‌های نمایشی همین نسخه محاسبه می‌شوند."
        actions={<><Button variant="secondary" asChild><Link href="/admin/analytics">تحلیل کامل <ArrowLeft /></Link></Button><Button asChild><Link href="/admin/titles/new"><Film /> افزودن محتوا</Link></Button></>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard title="کل فیلم‌ها" value={formatNumber(movies.length)} change={12.4} hint="در کاتالوگ" icon={Film} accent="primary" />
        <StatCard title="کل سریال‌ها" value={formatNumber(series.length)} change={8.1} hint="در کاتالوگ" icon={ListVideo} accent="violet" />
        <StatCard title="کل قسمت‌ها" value={formatNumber(episodes)} change={16.7} hint="در فصل‌ها" icon={Play} accent="blue" />
        <StatCard title="کاربران ثبت‌شده" value={formatNumber(users.length)} change={21.3} hint="حساب‌های نمونه" icon={Users} accent="green" />
        <StatCard title="اشتراک‌های فعال" value={formatNumber(activeSubscriptions)} change={9.8} hint="فعال و آزمایشی" icon={WalletCards} accent="secondary" />
        <StatCard title="کل زمان تماشا" value={`${formatCompact(totalWatchHours)} ساعت`} change={18.6} hint="تجمیعی" icon={Clock3} accent="primary" />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <ChartCard title="رشد کاربران" description="روند عضویت و ساعت تماشا در ماه‌های اخیر">
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={userGrowth} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="usersFill" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f4b860" stopOpacity={0.38} /><stop offset="95%" stopColor="#f4b860" stopOpacity={0} /></linearGradient>
                  <linearGradient id="watchFill" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ff6757" stopOpacity={0.25} /><stop offset="95%" stopColor="#ff6757" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => formatCompact(value)} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown, name: unknown) => [formatNumber(Number(value ?? 0)), name === "users" ? "کاربر" : "ساعت تماشا"]} />
                <Area type="monotone" dataKey="users" stroke="#f4b860" strokeWidth={2.5} fill="url(#usersFill)" />
                <Area type="monotone" dataKey="watchHours" stroke="#ff6757" strokeWidth={2} fill="url(#watchFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="سهم ژانرها از بازدید" description="بر اساس مجموع بازدید نمایشی آثار هر ژانر">
          <div className="h-52 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={genreStats} dataKey="value" nameKey="name" innerRadius={54} outerRadius={86} paddingAngle={3} stroke="none">
                  {genreStats.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown) => [formatCompact(Number(value ?? 0)), "بازدید"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
            {genreStats.map((entry) => (
              <div key={entry.name} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 text-muted"><span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} /> {entry.name}</span>
                <span className="font-medium">{formatCompact(entry.value)}</span>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <ChartCard title="عملکرد محتوا" description="شش عنوان پربازدید بر اساس بازدید نمایشی">
          <div className="h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topTitles.map((title) => ({ name: title.title, views: title.views, hours: title.watchHours }))} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => formatCompact(value)} />
                <YAxis type="category" dataKey="name" width={118} tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown, name: unknown) => [formatNumber(Number(value ?? 0)), name === "views" ? "بازدید" : "ساعت تماشا"]} />
                <Bar dataKey="views" fill="#f4b860" radius={[0, 6, 6, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="روند تماشا در هفته" description="ساعت تماشا به تفکیک موبایل و تلویزیون">
          <div className="h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={watchTrend} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => formatCompact(value)} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown, name: unknown) => [formatNumber(Number(value ?? 0)), name === "mobile" ? "موبایل" : "تلویزیون"]} />
                <Bar dataKey="mobile" stackId="a" fill="#f4b860" radius={[0, 0, 4, 4]} barSize={20} />
                <Bar dataKey="tv" stackId="a" fill="#ff6757" radius={[5, 5, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <section className="rounded-2xl border border-border bg-surface/60 p-5 xl:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <div><h2 className="text-base font-bold">پربازدیدترین‌ها</h2><p className="mt-1 text-xs text-muted">بر اساس آمار نمایشی</p></div>
            <Button variant="ghost" size="icon-sm" asChild><Link href="/admin/analytics" aria-label="تحلیل کامل"><ArrowLeft /></Link></Button>
          </div>
          <div className="space-y-3">
            {topTitles.slice(0, 5).map((title, index) => (
              <div key={title.id} className="flex items-center gap-3">
                <span className="w-4 text-center text-xs font-black text-muted-2">{formatNumber(index + 1)}</span>
                <Link href={`/title/${title.slug}`} className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md"><Image src={title.poster} alt="" fill sizes="40px" className="object-cover" /></Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/titles/${title.id}/edit`} className="block truncate text-sm font-semibold hover:text-primary">{title.title}</Link>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted"><span>{formatCompact(title.views)} بازدید</span><span>·</span><span className="flex items-center gap-0.5"><Star className="size-3 fill-primary text-primary" /> {formatNumber(title.rating)}</span></div>
                </div>
                <Badge variant="secondary" className="text-[10px]">{title.type === "movie" ? "فیلم" : "سریال"}</Badge>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface/60 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div><h2 className="text-base font-bold">فعالیت‌های اخیر</h2><p className="mt-1 text-xs text-muted">آخرین رویدادهای پنل</p></div>
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><Activity className="size-4" /></span>
          </div>
          <div className="space-y-1">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                <div className="min-w-0 flex-1"><p className="text-sm leading-6 text-foreground/85">{activity.text}</p><p className="mt-0.5 text-[11px] text-muted-2">{activity.time}</p></div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface/60 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div><h2 className="text-base font-bold">آخرین افزوده‌ها</h2><p className="mt-1 text-xs text-muted">جدیدترین عنوان‌های کاتالوگ</p></div>
            <Button variant="ghost" size="icon-sm" asChild><Link href="/admin/titles" aria-label="همه عنوان‌ها"><ArrowLeft /></Link></Button>
          </div>
          <div className="space-y-3">
            {recentUploads.map((title) => (
              <div key={title.id} className="flex items-center gap-3">
                <Link href={`/admin/titles/${title.id}/edit`} className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md"><Image src={title.poster} alt="" fill sizes="40px" className="object-cover" /></Link>
                <div className="min-w-0 flex-1"><Link href={`/admin/titles/${title.id}/edit`} className="block truncate text-sm font-semibold hover:text-primary">{title.title}</Link><p className="mt-1 text-[11px] text-muted">{formatDate(title.createdAt, "d MMM yyyy")}</p></div>
                <StatusBadge status={title.status} />
              </div>
            ))}
          </div>
          {pendingReviews > 0 && <Link href="/admin/reviews" className="mt-4 flex items-center justify-between rounded-xl border border-warning/20 bg-warning/8 px-3 py-2.5 text-xs text-warning"><span>{formatNumber(pendingReviews)} نظر در انتظار بررسی</span><ArrowLeft className="size-3.5" /></Link>}
        </section>
      </div>
    </div>
  );
}
