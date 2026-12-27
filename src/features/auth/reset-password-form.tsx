"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Loader2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { PasswordInput } from "@/features/auth/password-input";
import { sleep } from "@/lib/utils";
import { resetPasswordSchema, type ResetPasswordValues } from "@/lib/validations/auth";

export function ResetPasswordForm() {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema), defaultValues: { password: "", confirmPassword: "" } });

  async function onSubmit() {
    setLoading(true);
    await sleep(750);
    setLoading(false);
    setDone(true);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-success/25 bg-success/8 p-6 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success/12 text-success"><CheckCircle2 className="size-7" /></div>
        <h2 className="mt-4 text-lg font-bold">رمز عبور با موفقیت تغییر کرد</h2>
        <p className="mt-2 text-sm leading-7 text-muted">در نسخه نمایشی، رمز جدید فقط در همین جلسه در نظر گرفته می‌شود. حالا می‌توانید وارد شوید.</p>
        <Button asChild className="mt-5 w-full"><Link href="/login">ورود با رمز جدید <ArrowLeft /></Link></Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="reset-password">رمز عبور جدید</Label>
        <div className="relative"><LockKeyhole className="pointer-events-none absolute start-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted" /><PasswordInput id="reset-password" autoComplete="new-password" placeholder="رمز جدید" className="ps-10" aria-invalid={Boolean(errors.password)} {...register("password")} /></div>
        {errors.password && <p role="alert" className="text-xs text-danger">{errors.password.message}</p>}
        <p className="text-[11px] leading-5 text-muted">حداقل ۸ کاراکتر، شامل حرف و عدد.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="reset-confirm">تکرار رمز جدید</Label>
        <PasswordInput id="reset-confirm" autoComplete="new-password" placeholder="تکرار رمز جدید" aria-invalid={Boolean(errors.confirmPassword)} {...register("confirmPassword")} />
        {errors.confirmPassword && <p role="alert" className="text-xs text-danger">{errors.confirmPassword.message}</p>}
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading ? <><Loader2 className="animate-spin" /> در حال ذخیره...</> : <>تغییر رمز عبور <ArrowLeft /></>}</Button>
      <p className="text-center text-sm text-muted"><Link href="/login" className="font-semibold text-primary hover:underline">بازگشت به ورود</Link></p>
    </form>
  );
}
