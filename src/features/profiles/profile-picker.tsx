"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Logo } from "@/components/shared/logo";
import { ProfileFormDialog } from "@/features/profiles/profile-form-dialog";
import { useAppStore } from "@/stores/app-store";
import { cn } from "@/lib/utils";

export function ProfilePicker() {
  const router = useRouter();
  const profiles = useAppStore((state) => state.profiles);
  const currentProfileId = useAppStore((state) => state.currentProfileId);
  const setProfile = useAppStore((state) => state.setProfile);
  const [open, setOpen] = useState(false);

  function choose(profileId: string, name: string) {
    setProfile(profileId);
    toast.success(`خوش آمدید، ${name}!`);
    router.push("/");
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div className="absolute inset-0 cinematic-grid opacity-50" />
      <div className="absolute start-1/2 top-1/3 size-[32rem] -translate-x-1/2 rounded-full bg-primary/8 blur-3xl" />
      <header className="relative z-10 flex items-center justify-between px-5 py-6 sm:px-10">
        <Logo />
        <Button variant="ghost" asChild><Link href="/profile">مدیریت پروفایل‌ها <Pencil /></Link></Button>
      </header>
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 pb-16">
        <Badge variant="secondary" className="mb-4">انتخاب پروفایل</Badge>
        <h1 className="text-center text-3xl font-black tracking-tight sm:text-5xl">امشب با کدام پروفایل تماشا می‌کنید؟</h1>
        <p className="mt-3 text-center text-sm text-muted">هر پروفایل، پیشنهادها و تنظیمات تماشای خودش را دارد.</p>
        <div className="mt-10 flex max-w-4xl flex-wrap justify-center gap-5 sm:gap-8">
          {profiles.map((profile) => (
            <button key={profile.id} onClick={() => choose(profile.id, profile.name)} className="group flex w-28 flex-col items-center gap-3 focus-visible:rounded-2xl sm:w-36">
              <span className={cn("relative block aspect-square w-full overflow-hidden rounded-3xl border-2 transition-all duration-300 group-hover:-translate-y-1.5 group-hover:shadow-2xl", profile.id === currentProfileId ? "border-primary" : "border-transparent group-hover:border-white/30")}>
                <Avatar className="size-full rounded-3xl"><AvatarImage src={profile.avatar} alt={profile.name} /><AvatarFallback>{profile.name.slice(0, 1)}</AvatarFallback></Avatar>
                {profile.kids && <Badge variant="warning" className="absolute bottom-2 start-1/2 -translate-x-1/2">کودکان</Badge>}
              </span>
              <span className="flex items-center gap-1.5 text-sm font-bold text-muted transition-colors group-hover:text-primary">{profile.name}{profile.id === currentProfileId && <span className="size-1.5 rounded-full bg-primary" />}</span>
            </button>
          ))}
          <button onClick={() => setOpen(true)} className="group flex w-28 flex-col items-center gap-3 focus-visible:rounded-2xl sm:w-36">
            <span className="flex aspect-square w-full items-center justify-center rounded-3xl border-2 border-dashed border-border-strong text-muted transition-all group-hover:border-primary/50 group-hover:bg-primary/5 group-hover:text-primary"><Plus className="size-9" /></span>
            <span className="text-sm font-bold text-muted transition-colors group-hover:text-primary">افزودن پروفایل</span>
          </button>
        </div>
      </main>
      <ProfileFormDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
