"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Check, Loader2, LockKeyhole, Mail, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input, Label } from "@/components/ui/input";
import { PasswordInput } from "@/features/auth/password-input";
import { useAppStore } from "@/stores/app-store";
import { cn, sleep } from "@/lib/utils";
import { registerSchema, type RegisterValues } from "@/lib/validations/auth";

export function RegisterForm() {
  const router = useRouter();
  const login = useAppStore((state) => state.login);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, control, formState: { errors } } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "", terms: false },
  });
  const password = useWatch({ control, name: "password" }) ?? "";
  const rules = [
    { label: "حداقل ۸ کاراکتر", valid: password.length >= 8 },
    { label: "شامل حرف لاتین", valid: /[A-Za-z]/.test(password) },
    { label: "شامل عدد", valid: /[0-9]/.test(password) },
  ];

  async function onSubmit(values: RegisterValues) {
    setLoading(true);
    await sleep(800);
    login(values.email, values.name);
    toast.success("حساب نمایشی شما ساخته شد. خوش آمدید!");
    setLoading(false);
    router.push("/");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="register-name">نام و نام خانوادگی</Label>
        <div className="relative"><UserRound className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" /><Input id="register-name" autoComplete="name" placeholder="نام شما" className="ps-10" aria-invalid={Boolean(errors.name)} {...register("name")} /></div>
        {errors.name && <p role="alert" className="text-xs text-danger">{errors.name.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="register-email">ایمیل</Label>
        <div className="relative"><Mail className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" /><Input id="register-email" type="email" autoComplete="email" placeholder="name@example.com" className="ps-10" aria-invalid={Boolean(errors.email)} {...register("email")} /></div>
        {errors.email && <p role="alert" className="text-xs text-danger">{errors.email.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="register-password">رمز عبور</Label>
        <div className="relative"><LockKeyhole className="pointer-events-none absolute start-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted" /><PasswordInput id="register-password" autoComplete="new-password" placeholder="یک رمز قوی بسازید" className="ps-10" aria-invalid={Boolean(errors.password)} {...register("password")} /></div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
          {rules.map((rule) => <span key={rule.label} className={cn("inline-flex items-center gap-1 text-[11px]", rule.valid ? "text-success" : "text-muted")}><Check className={cn("size-3", !rule.valid && "opacity-30")} /> {rule.label}</span>)}
        </div>
        {errors.password && <p role="alert" className="text-xs text-danger">{errors.password.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="register-confirm">تکرار رمز عبور</Label>
        <PasswordInput id="register-confirm" autoComplete="new-password" placeholder="رمز را دوباره وارد کنید" aria-invalid={Boolean(errors.confirmPassword)} {...register("confirmPassword")} />
        {errors.confirmPassword && <p role="alert" className="text-xs text-danger">{errors.confirmPassword.message}</p>}
      </div>
      <div className="flex items-start gap-2.5">
        <Controller control={control} name="terms" render={({ field }) => <Checkbox id="terms" className="mt-0.5" checked={field.value} onCheckedChange={(value) => field.onChange(value === true)} />} />
        <div>
          <Label htmlFor="terms" className="cursor-pointer text-sm font-normal leading-6 text-muted">قوانین استفاده و سیاست حریم خصوصی پرده را می‌پذیرم.</Label>
          {errors.terms && <p role="alert" className="text-xs text-danger">{errors.terms.message}</p>}
        </div>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading ? <><Loader2 className="animate-spin" /> در حال ساخت حساب...</> : <>ساخت حساب <ArrowLeft /></>}</Button>
      <p className="text-center text-sm text-muted">قبلاً حساب دارید؟ <Link href="/login" className="font-semibold text-primary hover:underline">وارد شوید</Link></p>
    </form>
  );
}
