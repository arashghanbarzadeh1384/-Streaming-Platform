"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Captions,
  Gauge,
  Keyboard,
  Languages,
  Loader2,
  Maximize,
  Minimize,
  MonitorPlay,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Slider } from "@/components/ui/slider";
import { DEMO_VIDEO_FALLBACK, DEMO_VIDEO_URL } from "@/lib/constants";
import { formatClock, formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

interface VideoPlayerProps {
  titleId: string;
  episodeId?: string;
}

type SubtitleLanguage = "off" | "fa" | "en";

export function VideoPlayer({ titleId, episodeId }: VideoPlayerProps) {
  const router = useRouter();
  const titles = useAppStore((state) => state.titles);
  const progressEntries = useAppStore((state) => state.progress);
  const updateProgress = useAppStore((state) => state.updateProgress);
  const item = titles.find((entry) => entry.id === titleId);
  const allEpisodes = useMemo(
    () => item?.seasons?.flatMap((season) => season.episodes.map((episode) => ({ episode, season }))) ?? [],
    [item],
  );
  const currentIndex = allEpisodes.findIndex((entry) => entry.episode.id === episodeId);
  const currentEpisode = currentIndex >= 0 ? allEpisodes[currentIndex].episode : item?.seasons?.[0]?.episodes[0];
  const nextEpisode = currentIndex >= 0 ? allEpisodes[currentIndex + 1]?.episode : undefined;
  const previousEpisode = currentIndex > 0 ? allEpisodes[currentIndex - 1]?.episode : undefined;
  const initialProgress = progressEntries.find((entry) => entry.titleId === titleId && (entry.episodeId ?? undefined) === (currentEpisode?.id ?? undefined));

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | null>(null);
  const lastSaved = useRef(0);
  const resumed = useRef(false);
  const latestTime = useRef(0);
  const latestDuration = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState((currentEpisode?.duration ?? item?.runtime ?? 90) * 60);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [subtitle, setSubtitle] = useState<SubtitleLanguage>("fa");
  const [audio, setAudio] = useState("fa");
  const [quality, setQuality] = useState("auto");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [source, setSource] = useState(DEMO_VIDEO_URL);
  const [showControls, setShowControls] = useState(true);
  const [ended, setEnded] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [countdownCancelled, setCountdownCancelled] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const saveProgress = useCallback(
    (time: number, total: number) => {
      if (!item || total <= 0) return;
      updateProgress({ titleId: item.id, episodeId: currentEpisode?.id, progressSeconds: time, durationSeconds: total });
      lastSaved.current = time;
    },
    [currentEpisode?.id, item, updateProgress],
  );

  const seek = useCallback((value: number) => {
    const video = videoRef.current;
    if (!video) return;
    const next = Math.min(Math.max(0, value), duration || 0);
    video.currentTime = next;
    setCurrentTime(next);
    if (next < duration - 25) {
      setEnded(false);
      setCountdown(null);
      setCountdownCancelled(false);
    }
  }, [duration]);

  const togglePlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
      } catch {
        toast.error("پخش ویدیو آغاز نشد. دوباره تلاش کنید.");
      }
    } else {
      video.pause();
    }
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await containerRef.current.requestFullscreen();
    } catch {
      toast.error("تمام‌صفحه در این مرورگر در دسترس نیست.");
    }
  }, []);

  const goNext = useCallback(() => {
    if (!item || !nextEpisode) return;
    router.push(`/watch/${item.id}?episode=${nextEpisode.id}`);
  }, [item, nextEpisode, router]);

  const goPrevious = useCallback(() => {
    if (!item || !previousEpisode) return;
    router.push(`/watch/${item.id}?episode=${previousEpisode.id}`);
  }, [item, previousEpisode, router]);

  const showControlsTemporarily = useCallback(() => {
    setShowControls(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    if (videoRef.current && !videoRef.current.paused) {
      hideTimer.current = window.setTimeout(() => setShowControls(false), 3500);
    }
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName) || target.isContentEditable)) return;
      if (event.key === " " || event.key.toLowerCase() === "k") {
        event.preventDefault();
        void togglePlay();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        seek(currentTime + 10);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        seek(currentTime - 10);
      } else if (event.key.toLowerCase() === "m") {
        toggleMute();
      } else if (event.key.toLowerCase() === "f") {
        void toggleFullscreen();
      } else if (event.key.toLowerCase() === "n" && nextEpisode) {
        goNext();
      } else if (event.key.toLowerCase() === "p" && previousEpisode) {
        goPrevious();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentTime, goNext, goPrevious, nextEpisode, previousEpisode, seek, toggleFullscreen, toggleMute, togglePlay]);

  useEffect(() => {
    if (countdown === null || !item || !nextEpisode) return;
    if (countdown <= 0) {
      router.push(`/watch/${item.id}?episode=${nextEpisode.id}`);
      return;
    }
    const timer = window.setTimeout(() => setCountdown((current) => (current === null ? null : current - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, item, nextEpisode, router]);

  useEffect(() => {
    function onBeforeUnload() {
      if (latestDuration.current > 0) saveProgress(latestTime.current, latestDuration.current);
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (latestDuration.current > 0) saveProgress(latestTime.current, latestDuration.current);
    };
  }, [saveProgress]);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  if (!item) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black p-6 text-white">
        <EmptyState icon={MonitorPlay} title="عنوان برای پخش پیدا نشد" description="به کاتالوگ برگردید و عنوان دیگری را انتخاب کنید." className="border-white/15 bg-white/5 text-white" action={<Button asChild><Link href="/browse">بازگشت به کاوش</Link></Button>} />
      </div>
    );
  }

  const fallbackRuntime = item.runtime;

  function onLoadedMetadata() {
    const video = videoRef.current;
    if (!video) return;
    const total = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : (currentEpisode?.duration ?? fallbackRuntime) * 60;
    setDuration(total);
    latestDuration.current = total;
    if (!resumed.current) {
      resumed.current = true;
      const resumeAt = initialProgress?.progressSeconds ?? 0;
      if (resumeAt > 10 && resumeAt < total - 20) {
        video.currentTime = resumeAt;
        setCurrentTime(resumeAt);
        toast.info(`تماشا از ${formatClock(resumeAt)} ادامه یافت.`);
      }
    }
    setLoading(false);
  }

  function onTimeUpdate() {
    const video = videoRef.current;
    if (!video) return;
    const time = video.currentTime;
    setCurrentTime(time);
    latestTime.current = time;
    const total = video.duration || duration;
    if (time - lastSaved.current >= 5) saveProgress(time, total);
    const remaining = total - time;
    if (nextEpisode && !countdownCancelled && remaining <= 20 && remaining > 0 && time > 0) {
      setCountdown((current) => (current === null ? 5 : current));
    } else if (countdown !== null && !ended) {
      setCountdown(null);
    }
  }

  function onEnded() {
    const video = videoRef.current;
    setPlaying(false);
    setEnded(true);
    if (video) saveProgress(video.duration || duration, video.duration || duration);
    if (nextEpisode && !countdownCancelled) setCountdown(5);
  }

  function onError() {
    if (source !== DEMO_VIDEO_FALLBACK) {
      setSource(DEMO_VIDEO_FALLBACK);
      setLoading(true);
    } else {
      setLoading(false);
      setError(true);
    }
  }

  function retry() {
    setError(false);
    setLoading(true);
    setSource(DEMO_VIDEO_URL);
    window.setTimeout(() => videoRef.current?.load(), 0);
  }

  function changeVolume(value: number) {
    const video = videoRef.current;
    if (!video) return;
    video.volume = value;
    video.muted = value === 0;
    setVolume(value);
    setMuted(value === 0);
  }

  function changeRate(value: string) {
    const next = Number(value);
    if (videoRef.current) videoRef.current.playbackRate = next;
    setRate(next);
  }

  const episodeLabel = currentEpisode ? `فصل ${formatNumber(allEpisodes[currentIndex]?.season.number ?? 1)} · قسمت ${formatNumber(currentEpisode.number)}` : "فیلم";
  const subtitleText = subtitle === "fa" ? "این یک زیرنویس نمایشی برای دموی پخش است." : "This is a demo subtitle for the sample playback.";
  const showSkipIntro = currentTime > 5 && currentTime < 120;
  const showSkipRecap = Boolean(currentEpisode) && currentTime < 30;

  return (
    <div
      ref={containerRef}
      className="relative flex min-h-screen select-none items-center justify-center overflow-hidden bg-black text-white"
      onMouseMove={showControlsTemporarily}
      onTouchStart={showControlsTemporarily}
    >
      <video
        ref={videoRef}
        key={source}
        src={source}
        className="h-screen w-full object-contain"
        playsInline
        preload="metadata"
        onClick={() => void togglePlay()}
        onLoadedMetadata={onLoadedMetadata}
        onTimeUpdate={onTimeUpdate}
        onPlay={() => { setPlaying(true); setEnded(false); showControlsTemporarily(); }}
        onPause={() => setPlaying(false)}
        onEnded={onEnded}
        onWaiting={() => setLoading(true)}
        onCanPlay={() => setLoading(false)}
        onPlaying={() => setLoading(false)}
        onError={onError}
        onVolumeChange={(event) => { setVolume(event.currentTarget.volume); setMuted(event.currentTarget.muted); }}
      />

      <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/75 transition-opacity duration-300", showControls || !playing ? "opacity-100" : "opacity-0")} />

      {loading && !error && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/35">
          <Loader2 className="size-9 animate-spin text-primary" />
          <p className="text-xs text-white/65">در حال آماده‌سازی پخش نمایشی...</p>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/90 p-6 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl border border-white/15 bg-white/5"><MonitorPlay className="size-7 text-white/55" /></div>
          <div>
            <h1 className="text-lg font-bold">پخش ویدیوی نمایشی ممکن نیست</h1>
            <p className="mt-2 max-w-md text-sm leading-7 text-white/55">منبع عمومی ویدیو در دسترس نیست. این یک خطای شبکه در دمو است؛ در محصول واقعی، پخش از CDN و لایه DRM انجام می‌شود.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={retry}><RotateCcw /> تلاش دوباره</Button>
            <Button variant="glass" asChild><Link href={`/title/${item.slug}`}>بازگشت به جزئیات</Link></Button>
          </div>
        </div>
      )}

      {!error && !playing && !loading && !ended && (
        <button onClick={() => void togglePlay()} className="absolute inset-0 z-10 flex items-center justify-center" aria-label="پخش ویدیو">
          <span className="flex size-20 items-center justify-center rounded-full border border-white/20 bg-black/45 backdrop-blur-md transition-transform hover:scale-105">
            <Play className="size-8 fill-white ps-1" />
          </span>
        </button>
      )}

      {subtitle !== "off" && playing && !error && (
        <div className="pointer-events-none absolute inset-x-4 bottom-28 z-10 flex justify-center sm:bottom-32">
          <p className="rounded-lg bg-black/75 px-4 py-2 text-center text-sm font-medium text-white shadow-xl backdrop-blur-sm sm:text-base" dir={subtitle === "fa" ? "rtl" : "ltr"}>
            {subtitleText}
          </p>
        </div>
      )}

      {countdown !== null && nextEpisode && !error && (
        <div className="absolute bottom-32 end-5 z-30 w-72 rounded-2xl border border-white/15 bg-black/80 p-4 shadow-2xl backdrop-blur-xl sm:bottom-36">
          <div className="flex items-center gap-3">
            <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg"><Image src={nextEpisode.thumbnail} alt="" fill sizes="96px" className="object-cover" /></span>
            <div className="min-w-0">
              <p className="text-[11px] text-white/55">قسمت بعد در {formatNumber(countdown)} ثانیه</p>
              <p className="mt-1 truncate text-sm font-bold">{nextEpisode.title}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" className="flex-1" onClick={goNext}><Play className="fill-current" /> پخش قسمت بعد</Button>
            <Button size="sm" variant="glass" onClick={() => { setCountdown(null); setCountdownCancelled(true); }}>لغو</Button>
          </div>
        </div>
      )}

      {ended && nextEpisode && countdown === null && !countdownCancelled && !error && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-black/65 p-6 text-center">
          <p className="text-sm text-white/65">قسمت تمام شد</p>
          <h1 className="text-2xl font-black">{nextEpisode.title}</h1>
          <Button onClick={goNext} size="lg"><SkipForward /> پخش قسمت بعد</Button>
        </div>
      )}

      <div className={cn("absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4 transition-opacity duration-300 sm:p-6", showControls || !playing ? "opacity-100" : "pointer-events-none opacity-0")}>
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="glass" size="icon" asChild><Link href={`/title/${item.slug}`} aria-label="بازگشت به جزئیات"><ArrowRight /></Link></Button>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold sm:text-base">{item.title}</p>
            <p className="mt-0.5 truncate text-[11px] text-white/55">{episodeLabel}{currentEpisode ? ` · ${currentEpisode.title}` : ""}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="dark" className="hidden border-primary/25 text-primary sm:inline-flex">پخش نمایشی · بدون DRM</Badge>
          <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
            <DialogTrigger asChild><Button variant="glass" size="icon" aria-label="میانبرهای صفحه‌کلید"><Keyboard /></Button></DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>میانبرهای صفحه‌کلید</DialogTitle>
                <DialogDescription>برای کنترل سریع‌تر پخش از این کلیدها استفاده کنید.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-2 text-sm">
                {[["Space / K", "پخش یا توقف"], ["→ / ←", "۱۰ ثانیه جلو / عقب"], ["M", "قطع یا وصل صدا"], ["F", "تمام‌صفحه"], ["N / P", "قسمت بعد / قبل"]].map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2.5">
                    <span className="text-muted">{label}</span>
                    <kbd className="rounded border border-border-strong bg-surface-3 px-2 py-0.5 font-sans text-xs">{key}</kbd>
                  </div>
                ))}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {(showSkipIntro || showSkipRecap) && !error && (
        <div className={cn("absolute bottom-24 end-4 z-20 flex gap-2 transition-opacity sm:bottom-28 sm:end-6", showControls || !playing ? "opacity-100" : "pointer-events-none opacity-0")}>
          {showSkipRecap && <Button variant="glass" onClick={() => seek(30)}>رد کردن خلاصه</Button>}
          {showSkipIntro && <Button variant="white" onClick={() => seek(Math.min(90, duration))}>رد کردن تیتراژ <SkipForward /></Button>}
        </div>
      )}

      <div className={cn("absolute inset-x-0 bottom-0 z-20 p-4 transition-all duration-300 sm:p-6", showControls || !playing ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0")}>
        <div className="mx-auto max-w-6xl">
          <div className="mb-3 flex items-center gap-3">
            <span className="w-12 shrink-0 text-[11px] tabular-nums text-white/70">{formatClock(currentTime)}</span>
            <Slider value={[Math.min(currentTime, duration || 1)]} max={duration || 1} step={1} onValueChange={([value]) => seek(value)} className="flex-1" aria-label="نوار پیشرفت پخش" />
            <span className="w-12 shrink-0 text-end text-[11px] tabular-nums text-white/70">{formatClock(duration)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="glass" size="icon" onClick={() => void togglePlay()} aria-label={playing ? "توقف" : "پخش"}>{playing ? <Pause className="fill-current" /> : <Play className="fill-current ps-0.5" />}</Button>
            {currentEpisode && <Button variant="glass" size="icon" onClick={goPrevious} disabled={!previousEpisode} aria-label="قسمت قبل"><SkipBack /></Button>}
            {currentEpisode && <Button variant="glass" size="icon" onClick={goNext} disabled={!nextEpisode} aria-label="قسمت بعد"><SkipForward /></Button>}
            <div className="flex items-center gap-1.5">
              <Button variant="glass" size="icon" onClick={toggleMute} aria-label={muted ? "وصل صدا" : "قطع صدا"}>{muted || volume === 0 ? <VolumeX /> : <Volume2 />}</Button>
              <Slider value={[muted ? 0 : volume]} max={1} step={0.05} onValueChange={([value]) => changeVolume(value)} className="hidden w-24 sm:flex" aria-label="بلندی صدا" />
            </div>
            <span className="mx-1 hidden h-5 w-px bg-white/15 sm:block" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="glass" size="sm"><Gauge /> {formatNumber(rate)}×</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>سرعت پخش</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={String(rate)} onValueChange={changeRate}>
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((value) => <DropdownMenuRadioItem key={value} value={String(value)}>{formatNumber(value)}×</DropdownMenuRadioItem>)}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="glass" size="sm"><Captions /> زیرنویس</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>زیرنویس</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={subtitle} onValueChange={(value) => setSubtitle(value as SubtitleLanguage)}>
                  <DropdownMenuRadioItem value="off">خاموش</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="fa">فارسی</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="glass" size="sm"><Languages /> صدا</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>صدای اثر</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={audio} onValueChange={setAudio}>
                  <DropdownMenuRadioItem value="fa">فارسی (اصلی)</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="glass" size="sm"><Settings2 /> {quality === "auto" ? "خودکار" : quality}</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>کیفیت نمایش</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={quality} onValueChange={setQuality}>
                  <DropdownMenuRadioItem value="auto">خودکار</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="4K HDR">4K HDR</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="1080p">1080p</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="720p">720p</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="ms-auto flex items-center gap-1.5">
              <Badge variant="dark" className="hidden text-white/60 md:inline-flex">منبع نمونه: Big Buck Bunny</Badge>
              <Button variant="glass" size="icon" onClick={() => void toggleFullscreen()} aria-label="تمام‌صفحه">{isFullscreen ? <Minimize /> : <Maximize />}</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
