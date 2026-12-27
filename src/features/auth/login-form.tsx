"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2, LockKeyhole, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input, Label } from "@/components/ui/input";
import { PasswordInput } from "@/features/auth/password-input";
import { useAppStore } from "@/stores/app-store";
import { sleep } from "@/lib/utils";
import { isApiEnabled } from "@/lib/api/config";
import { ApiError } from "@/lib/api/types";
import { apiAuthService } from "@/services/api/auth-service";
import { toSessionSnapshot } from "@/services/api/session-mapper";
import { loginSchema, type LoginValues } from "@/lib/validations/auth";

export function LoginForm() {
  const router = useRouter();
  const login = useAppStore((state) => state.login);
  const setSession = useAppStore((state) => state.setSession);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, control, formState: { errors } } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "user1@pardeh.example", password: "Pardeh@1234", remember: true },
  });

  async function onSubmit(values: LoginValues) {
    setLoading(true);
    setFormError("");

    if (isApiEnabled()) {
      try {
        const user = await apiAuthService.login({
          email: values.email,
          password: values.password,
          rememberMe: values.remember,
        });
        const snapshot = toSessionSnapshot(user);
        setSession(snapshot);
        toast.success("خوش آمدید! ورود با موفقیت انجام شد.");
        setLoading(false);
        router.push(snapshot.role === "admin" ? "/admin" : "/profiles");
        return;
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 400 || error.status === 429)) {
          setFormError(error.message);
          setLoading(false);
          return;
        }
        // The API is unreachable: fall back to the offline demo login below.
      }
    }

    await sleep(700);
    if (values.email.toLowerCase().startsWith("blocked")) {
      setFormError("این حساب نمایشی معلق شده است. با ایمیل دیگری تلاش کنید.");
      setLoading(false);
      return;
    }
    login(values.email, values.email.toLowerCase().includes("admin") ? "مدیر پرده" : "آرمین رضایی");
    toast.success("خوش آمدید! ورود با موفقیت انجام شد.");
    setLoading(false);
    router.push(values.email.toLowerCase().includes("admin") ? "/admin" : "/");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {formError && <div role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger">{formError}</div>}
      <div className="space-y-2">
        <Label htmlFor="login-email">ایمیل</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input id="login-email" type="email" autoComplete="email" placeholder="name@example.com" className="ps-10" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "login-email-error" : undefined} {...register("email")} />
        </div>
        {errors.email && <p id="login-email-error" role="alert" className="text-xs text-danger">{errors.email.message}</p>}
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="login-password">رمز عبور</Label>
          <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">رمز را فراموش کردید؟</Link>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute start-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted" />
          <PasswordInput id="login-password" autoComplete="current-password" placeholder="رمز عبور" className="ps-10" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "login-password-error" : undefined} {...register("password")} />
        </div>
        {errors.password && <p id="login-password-error" role="alert" className="text-xs text-danger">{errors.password.message}</p>}
      </div>
      <div className="flex items-center gap-2">
        <Controller
          control={control}
          name="remember"
          render={({ field }) => <Checkbox id="remember" checked={field.value} onCheckedChange={(value) => field.onChange(value === true)} />}
        />
        <Label htmlFor="remember" className="cursor-pointer text-sm font-normal text-muted">مرا به خاطر بسپار</Label>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? <><Loader2 className="animate-spin" /> در حال ورود...</> : <>ورود به پرده <ArrowLeft /></>}
      </Button>
      <p className="text-center text-sm text-muted">حساب ندارید؟ <Link href="/register" className="font-semibold text-primary hover:underline">ساخت حساب جدید</Link></p>
      <div className="rounded-xl border border-border bg-surface-2/60 p-3 text-[11px] leading-5 text-muted">
        <strong className="text-foreground">حساب دمو:</strong> ایمیل و رمز از پیش پر شده‌اند. برای ورود به پنل مدیریت، ایمیل را به <span dir="ltr">admin@pardeh.example</span> تغییر دهید.
      </div>
    </form>
  );
}
