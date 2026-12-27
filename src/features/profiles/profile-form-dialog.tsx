"use client";

import { useState } from "react";
import { Check, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAppStore } from "@/stores/app-store";
import { cn, sleep } from "@/lib/utils";
import type { UserProfile } from "@/types";

interface ProfileFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile?: UserProfile;
}

const avatars = Array.from({ length: 8 }, (_, index) => `/images/avatars/avatar-${index + 1}.svg`);

export function ProfileFormDialog(props: ProfileFormDialogProps) {
  if (!props.open) return null;
  return <ProfileFormDialogContent key={props.profile?.id ?? "new-profile"} {...props} />;
}

function ProfileFormDialogContent({ open, onOpenChange, profile }: ProfileFormDialogProps) {
  const addProfile = useAppStore((state) => state.addProfile);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const [name, setName] = useState(profile?.name ?? "");
  const [avatar, setAvatar] = useState(profile?.avatar ?? avatars[0]);
  const [kids, setKids] = useState(profile?.kids ?? false);
  const [language, setLanguage] = useState<"fa" | "en">(profile?.language ?? "fa");
  const [autoplay, setAutoplay] = useState(profile?.autoplay ?? true);
  const [quality, setQuality] = useState<"auto" | "1080p" | "720p">(profile?.quality ?? "auto");
  const [subtitles, setSubtitles] = useState(profile?.subtitles ?? true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("نام پروفایل باید حداقل ۲ کاراکتر باشد.");
      return;
    }
    setSaving(true);
    await sleep(350);
    const data = { name: name.trim(), avatar, kids, language, autoplay, quality, subtitles };
    if (profile) {
      updateProfile({ ...profile, ...data });
      toast.success("تغییرات پروفایل ذخیره شد.");
    } else {
      addProfile(data);
      toast.success("پروفایل جدید ساخته شد.");
    }
    setSaving(false);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{profile ? "ویرایش پروفایل" : "ساخت پروفایل جدید"}</DialogTitle>
          <DialogDescription>هر پروفایل می‌تواند تنظیمات تماشا و سطح دسترسی مستقل داشته باشد.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="profile-name">نام پروفایل</Label>
            <Input id="profile-name" value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="مثلاً: آرمین" aria-invalid={Boolean(error)} autoFocus />
            {error && <p role="alert" className="text-xs text-danger">{error}</p>}
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">انتخاب آواتار</p>
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
              {avatars.map((item) => (
                <button key={item} type="button" onClick={() => setAvatar(item)} className={cn("relative rounded-full p-0.5 transition-all", avatar === item ? "ring-2 ring-primary ring-offset-2 ring-offset-surface" : "opacity-65 hover:opacity-100")} aria-label="انتخاب آواتار" aria-pressed={avatar === item}>
                  <Avatar className="size-full aspect-square"><AvatarImage src={item} alt="" /><AvatarFallback>پ</AvatarFallback></Avatar>
                  {avatar === item && <span className="absolute -bottom-0.5 -end-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="size-2.5" /></span>}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 rounded-xl border border-border bg-surface-2/50 p-4 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <div><Label htmlFor="kids-profile">پروفایل کودکان</Label><p className="mt-1 text-[11px] leading-5 text-muted">فقط محتوای مناسب سنین پایین نمایش داده می‌شود.</p></div>
              <Switch id="kids-profile" checked={kids} onCheckedChange={setKids} />
            </div>
            <div className="space-y-2">
              <Label>زبان رابط</Label>
              <Select value={language} onValueChange={(value) => setLanguage(value as "fa" | "en")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="fa">فارسی</SelectItem><SelectItem value="en">English (به‌زودی)</SelectItem></SelectContent></Select>
            </div>
            <div className="space-y-2">
              <Label>کیفیت پخش</Label>
              <Select value={quality} onValueChange={(value) => setQuality(value as "auto" | "1080p" | "720p")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="auto">خودکار</SelectItem><SelectItem value="1080p">1080p</SelectItem><SelectItem value="720p">720p</SelectItem></SelectContent></Select>
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="autoplay-profile" className="font-normal">پخش خودکار قسمت بعد</Label>
              <Switch id="autoplay-profile" checked={autoplay} onCheckedChange={setAutoplay} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="subtitle-profile" className="font-normal">نمایش زیرنویس</Label>
              <Switch id="subtitle-profile" checked={subtitles} onCheckedChange={setSubtitles} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>انصراف</Button>
            <Button type="submit" disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <Save />} ذخیره پروفایل</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
