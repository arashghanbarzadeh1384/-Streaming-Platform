"use client";

import { useState } from "react";
import { PlayCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button, type ButtonProps } from "@/components/ui/button";

interface TrailerModalProps {
  title: string;
  /** Trailer source from the catalog (`Title.trailerUrl`). No URL is hardcoded in the component. */
  src?: string;
  triggerLabel?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}

export function TrailerModal({ title, src = "", triggerLabel = "تماشای تریلر", variant = "glass", size = "lg", className }: TrailerModalProps) {
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const unavailable = failed || !src;
  return (
    <Dialog open={open} onOpenChange={(value) => { setOpen(value); if (!value) setFailed(false); }}>
      <DialogTrigger asChild>
        <Button variant={variant} size={size} className={className}><PlayCircle /> {triggerLabel}</Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl p-0 sm:p-0">
        <DialogHeader className="p-5 pe-14 pb-3">
          <DialogTitle>تریلر {title}</DialogTitle>
          <DialogDescription>ویدیوی نمونه عمومی برای نمایش قابلیت پخش؛ این تریلر رسمی اثر نیست.</DialogDescription>
        </DialogHeader>
        <div className="relative aspect-video overflow-hidden bg-black">
          {unavailable ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
              <PlayCircle className="size-12 text-muted" />
              <p className="font-semibold text-white">تریلر برای این عنوان ثبت نشده است</p>
              <p className="max-w-sm text-xs leading-6 text-white/55">آدرس تریلر از سرور محتوا خوانده می‌شود؛ اگر تنظیم نشده باشد یا در دسترس نباشد، این پیام نمایش داده می‌شود.</p>
              {failed && src ? <Button variant="glass" size="sm" onClick={() => setFailed(false)}>تلاش دوباره</Button> : null}
            </div>
          ) : (
            <video
              key={open ? "open" : "closed"}
              src={src}
              controls
              autoPlay
              playsInline
              className="size-full object-contain"
              onError={() => setFailed(true)}
            />
          )}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-[11px] text-muted">
          <span>منبع تریلر از داده‌های کاتالوگ</span>
          <span>بدون DRM · فقط دمو</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
