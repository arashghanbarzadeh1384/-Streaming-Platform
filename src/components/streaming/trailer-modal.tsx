"use client";

import { useState } from "react";
import { PlayCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button, type ButtonProps } from "@/components/ui/button";
import { DEMO_VIDEO_FALLBACK, DEMO_VIDEO_URL } from "@/lib/constants";

interface TrailerModalProps {
  title: string;
  triggerLabel?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}

export function TrailerModal({ title, triggerLabel = "تماشای تریلر", variant = "glass", size = "lg", className }: TrailerModalProps) {
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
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
          {failed ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
              <PlayCircle className="size-12 text-muted" />
              <p className="font-semibold text-white">منبع ویدیوی نمایشی در دسترس نیست</p>
              <p className="max-w-sm text-xs leading-6 text-white/55">اتصال شبکه یا منبع عمومی پاسخ نداد. رابط پخش سالم است و در نسخه واقعی، ویدیوی تریلر از سرور پخش بارگذاری می‌شود.</p>
              <Button variant="glass" size="sm" onClick={() => setFailed(false)}>تلاش دوباره</Button>
            </div>
          ) : (
            <video
              key={open ? "open" : "closed"}
              src={DEMO_VIDEO_URL}
              controls
              autoPlay
              playsInline
              className="size-full object-contain"
              onError={(event) => {
                const video = event.currentTarget;
                if (video.src !== DEMO_VIDEO_FALLBACK) video.src = DEMO_VIDEO_FALLBACK;
                else setFailed(true);
              }}
            />
          )}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-[11px] text-muted">
          <span>منبع نمایشی: Big Buck Bunny (Creative Commons)</span>
          <span>بدون DRM · فقط دمو</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
