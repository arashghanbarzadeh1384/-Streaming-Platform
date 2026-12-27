import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";

export const metadata: Metadata = { title: "بازیابی رمز عبور", description: "بازیابی رمز عبور حساب نمایشی پرده." };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="رمز عبور را فراموش کردید؟" description="ایمیل حساب خود را وارد کنید تا لینک بازیابی برایتان ارسال شود.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
