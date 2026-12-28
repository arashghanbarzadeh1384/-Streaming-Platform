"use client";

import { useRef, useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  aspect?: "poster" | "backdrop" | "square";
  hint?: string;
}

export function ImageUpload({ label, value, onChange, aspect = "backdrop", hint = "فایل تصویر فقط در مرورگر پیش‌نمایش داده می‌شود و جایی آپلود نمی‌شود." }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("فقط فایل تصویری مجاز است.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("حجم تصویر باید کمتر از ۵ مگابایت باشد.");
      return;
    }
    setError("");
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => onChange(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(file);
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className={cn("relative overflow-hidden rounded-xl border border-dashed border-border-strong bg-surface-2/50", aspect === "poster" && "aspect-[2/3] max-w-44", aspect === "backdrop" && "aspect-video", aspect === "square" && "aspect-square max-w-44")}>
        {value ? (
          <>
            <Image src={value} alt={`پیش‌نمایش ${label}`} fill sizes="400px" className="object-cover" unoptimized={value.startsWith("data:") || value.startsWith("blob:")} />
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/55 opacity-0 transition-opacity hover:opacity-100">
              <Button type="button" size="sm" variant="glass" onClick={() => inputRef.current?.click()}><Upload /> تغییر</Button>
              <Button type="button" size="icon-sm" variant="glass" onClick={() => { onChange(""); setFileName(""); }} aria-label="حذف تصویر"><Trash2 /></Button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => inputRef.current?.click()} className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center text-muted transition-colors hover:bg-surface-3/50 hover:text-foreground">
            <span className="flex size-11 items-center justify-center rounded-xl border border-border bg-surface"><ImagePlus className="size-5" /></span>
            <span className="text-sm font-semibold">انتخاب تصویر</span>
            <span className="text-[11px] text-muted-2">PNG، JPG یا WebP · حداکثر ۵MB</span>
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" onChange={choose} className="sr-only" aria-label={label} />
      <p className="mt-2 text-[11px] leading-5 text-muted-2">{fileName ? `فایل انتخاب‌شده: ${fileName} · ` : ""}{hint}</p>
      {error && <p role="alert" className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
