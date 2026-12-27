"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { sleep } from "@/lib/utils";
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/lib/validations/auth";

export function ForgotPasswordForm() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, getValues, formState: { errors } } = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  async function onSubmit() {
    setLoading(true);
    await sleep(700);
    setLoading(false);
    setSent(true);
  }

  if (sent) {
    return (
      <div className="rounded-2xl border border-success/25 bg-success/8 p-6 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success/12 text-success"><CheckCircle2 className="size-7" /></div>
        <h2 className="mt-4 text-lg font-bold">ایمیل بازیابی ارسال شد</h2>
        <p className="mt-2 text-sm leading-7 text-muted">اگر <span dir="ltr" className="font-medium text-foreground">{getValues("email")}</span> در سیستم نمایشی ثبت شده باشد، لینک بازیابی برای آن ارسال می‌شود. در این دمو هیچ ایمیلی واقعاً ارسال نمی‌شود.</p>
        <Button asChild className="mt-5 w-full"><Link href="/reset-password">رفتن به صفحه تعیین رمز جدید <ArrowLeft /></Link></Button>
        <Link href="/login" className="mt-4 inline-block text-xs text-muted hover:text-primary">بازگشت به ورود</Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="forgot-email">ایمیل حساب</Label>
        <div className="relative"><Mail className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" /><Input id="forgot-email" type="email" autoComplete="email" placeholder="name@example.com" className="ps-10" aria-invalid={Boolean(errors.email)} {...register("email")} /></div>
        {errors.email && <p role="alert" className="text-xs text-danger">{errors.email.message}</p>}
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading ? <><Loader2 className="animate-spin" /> در حال ارسال...</> : <>ارسال لینک بازیابی <ArrowLeft /></>}</Button>
      <p className="text-center text-sm text-muted">رمزتان را به یاد آوردید؟ <Link href="/login" className="font-semibold text-primary hover:underline">بازگشت به ورود</Link></p>
    </form>
  );
}
