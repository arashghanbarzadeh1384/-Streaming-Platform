"use client";

import { useMemo, useState } from "react";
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
import { Clock3, Film, ListVideo, Play, Star, Users, WalletCards } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ChartCard } from "@/components/admin/chart-card";
import { StatCard } from "@/components/admin/stat-card";
import { userGrowth, watchTrend } from "@/data/mock/admin";
import { formatCompact, formatNumber } from "@/lib/formatters";
import { useAppStore } from "@/stores/app-store";

const tooltipStyle = {
  background: "var(--surface-3)",
  border: "1px solid var(--border-strong)",
  borderRadius: "12px",
  fontFamily: "var(--font-vazirmatn)",
  fontSize: "12px",
};

const planColors = ["#7c8799", "#f4b860", "#ff6757", "#8b7cf6"];
const rangeLabels: Record<string, string> = {
  "30": "۳۰ روز اخیر",
  "90": "۹۰ روز اخیر",
  "365": "یک سال اخیر",
};

export function AnalyticsContent() {
  const titles = useAppStore((state) => state.titles);
  const users = useAppStore((state) => state.users);
  const subscriptions = useAppStore((state) => state.subscriptions);
  const plans = useAppStore((state) => state.plans);
  const genres = useAppStore((state) => state.genres);
  const [range, setRange] = useState("90");

  const movies = titles.filter((title) => title.type === "movie");
  const series = titles.filter((title) => title.type === "series");
  const activeSubscriptions = subscriptions.filter((item) => item.status === "active" || item.status === "trial").length;
  const totalWatchHours = titles.reduce((sum, title) => sum + title.watchHours, 0);
  const averageRating = titles.length ? titles.reduce((sum, title) => sum + title.rating, 0) / titles.length : 0;

  const growthData = useMemo(() => {
    const count = range === "30" ? 3 : range === "90" ? 6 : userGrowth.length;
    return userGrowth.slice(-count);
  }, [range]);

  const watchData = useMemo(() => {
    const count = range === "30" ? 4 : 7;
    return watchTrend.slice(-count);
  }, [range]);

  const topMovies = useMemo(() => [...movies].sort((a, b) => b.views - a.views).slice(0, 6), [movies]);
  const topSeries = useMemo(() => [...series].sort((a, b) => b.views - a.views).slice(0, 6), [series]);

  const topEpisodes = useMemo(
    () =>
      series
        .flatMap((title) =>
          (title.seasons ?? []).flatMap((season) =>
            season.episodes.map((episode) => ({
              id: episode.id,
              title: episode.title,
              seriesId: title.id,
              seriesTitle: title.title,
              seriesSlug: title.slug,
              poster: title.poster,
              season: season.number,
              episode: episode.number,
              views: Math.round(title.views * (0.42 / Math.max(1, episode.number + 1))) + (season.number === 1 ? 12000 : 0),
              duration: episode.duration,
            })),
          ),
        )
        .sort((a, b) => b.views - a.views)
        .slice(0, 8),
    [series],
  );

  const genreData = useMemo(
    () =>
      genres
        .map((genre) => ({
          name: genre.name,
          views: titles.filter((title) => title.genres.includes(genre.id)).reduce((sum, title) => sum + title.views, 0),
          color: genre.color,
        }))
        .filter((item) => item.views > 0)
        .sort((a, b) => b.views - a.views)
        .slice(0, 8),
    [genres, titles],
  );

  const subscriptionData = useMemo(
    () =>
      plans.map((plan) => ({
        name: plan.name,
        value: subscriptions.filter((item) => item.planId === plan.id).length,
      })),
    [plans, subscriptions],
  );

  return (
    <div>
      <AdminPageHeader
        title="تحلیل‌ها و گزارش‌ها"
        description="عملکرد محتوا، رشد کاربران، محبوبیت ژانرها و توزیع اشتراک‌ها بر پایه داده‌های نمایشی همین نسخه. بازه زمانی را تغییر دهید تا نمودارها به‌روز شوند."
        actions={
          <Select value={range} onValueChange={setRange}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(rangeLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard title="کاربران ثبت‌شده" value={formatNumber(users.length)} change={21.3} hint="کل حساب‌های نمایشی" icon={Users} accent="green" />
        <StatCard title="اشتراک فعال" value={formatNumber(activeSubscriptions)} change={9.8} hint="فعال و آزمایشی" icon={WalletCards} accent="primary" />
        <StatCard title="زمان تماشا" value={`${formatCompact(totalWatchHours)} ساعت`} change={18.6} hint="مجموع کاتالوگ" icon={Clock3} accent="secondary" />
        <StatCard title="میانگین امتیاز" value={formatNumber(Number(averageRating.toFixed(1)))} change={2.4} hint="داده نمایشی" icon={Star} accent="blue" />
        <StatCard title="فیلم‌ها" value={formatNumber(movies.length)} change={12.4} hint="عناوین منتشرشده و پیش‌نویس" icon={Film} accent="violet" />
        <StatCard title="سریال‌ها" value={formatNumber(series.length)} change={8.1} hint="با فصل‌های نمایشی" icon={ListVideo} accent="primary" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <ChartCard title="رشد کاربران و زمان تماشا" description={`روند ${rangeLabels[range]} بر اساس داده‌های ماهانه نمایشی`}>
          <div className="h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="analyticsUsers" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f4b860" stopOpacity={0.4} /><stop offset="95%" stopColor="#f4b860" stopOpacity={0} /></linearGradient>
                  <linearGradient id="analyticsWatch" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ff6757" stopOpacity={0.28} /><stop offset="95%" stopColor="#ff6757" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => formatCompact(value)} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown, name: unknown) => [formatNumber(Number(value ?? 0)), name === "users" ? "کاربر" : "ساعت تماشا"]} />
                <Area type="monotone" dataKey="users" stroke="#f4b860" strokeWidth={2.5} fill="url(#analyticsUsers)" />
                <Area type="monotone" dataKey="watchHours" stroke="#ff6757" strokeWidth={2} fill="url(#analyticsWatch)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="توزیع اشتراک‌ها" description="سهم هر پلن از اشتراک‌های ثبت‌شده">
          <div className="h-56 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={subscriptionData} dataKey="value" nameKey="name" innerRadius={54} outerRadius={88} paddingAngle={3} stroke="none">
                  {subscriptionData.map((entry, index) => <Cell key={entry.name} fill={planColors[index % planColors.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown) => [`${formatNumber(Number(value ?? 0))} اشتراک`, "تعداد"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {subscriptionData.map((entry, index) => (
              <div key={entry.name} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 text-muted"><span className="size-2 rounded-full" style={{ backgroundColor: planColors[index % planColors.length] }} /> {entry.name}</span>
                <span className="font-semibold">{formatNumber(entry.value)}</span>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <ChartCard title="محبوب‌ترین فیلم‌ها" description="بر اساس مجموع بازدید نمایشی">
          <div className="h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topMovies.map((title) => ({ name: title.title, views: title.views }))} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => formatCompact(value)} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown) => [formatNumber(Number(value ?? 0)), "بازدید"]} />
                <Bar dataKey="views" fill="#f4b860" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="محبوب‌ترین سریال‌ها" description="بر اساس مجموع بازدید نمایشی">
          <div className="h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSeries.map((title) => ({ name: title.title, views: title.views }))} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => formatCompact(value)} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown) => [formatNumber(Number(value ?? 0)), "بازدید"]} />
                <Bar dataKey="views" fill="#ff6757" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <ChartCard title="محبوبیت ژانرها" description="مجموع بازدید عناوین هر ژانر در کاتالوگ">
          <div className="h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={genreData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => formatCompact(value)} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown) => [formatNumber(Number(value ?? 0)), "بازدید"]} />
                <Bar dataKey="views" radius={[6, 6, 0, 0]} barSize={28}>
                  {genreData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="روند زمان تماشا" description="تفکیک موبایل و تلویزیون در هفته نمایشی">
          <div className="h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={watchData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => formatCompact(value)} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown, name: unknown) => [formatNumber(Number(value ?? 0)), name === "mobile" ? "موبایل" : "تلویزیون"]} />
                <Bar dataKey="mobile" stackId="a" fill="#f4b860" barSize={24} />
                <Bar dataKey="tv" stackId="a" fill="#ff6757" radius={[5, 5, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <section className="mt-5 rounded-2xl border border-border bg-surface/60 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><h2 className="text-base font-bold">محبوب‌ترین قسمت‌ها</h2><p className="mt-1 text-xs text-muted">رتبه‌بندی نمایشی بر اساس بازدید تخمینی قسمت‌ها</p></div>
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Play className="size-4 fill-current" /></span>
        </div>
        <div className="grid gap-2 lg:grid-cols-2">
          {topEpisodes.map((episode, index) => (
            <Link key={episode.id} href={`/watch/${episode.seriesId}?episode=${episode.id}`} className="flex items-center gap-3 rounded-xl border border-transparent p-2.5 transition-colors hover:border-border hover:bg-surface-2/60">
              <span className="w-5 text-center text-xs font-black text-muted-2">{formatNumber(index + 1)}</span>
              <span className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md bg-surface-2"><Image src={episode.poster} alt="" fill sizes="40px" className="object-cover" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{episode.seriesTitle} · {episode.title}</p>
                <p className="mt-1 text-[11px] text-muted">فصل {formatNumber(episode.season)} · قسمت {formatNumber(episode.episode)} · {formatNumber(episode.duration)} دقیقه</p>
              </div>
              <Badge variant="secondary">{formatCompact(episode.views)} بازدید</Badge>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
