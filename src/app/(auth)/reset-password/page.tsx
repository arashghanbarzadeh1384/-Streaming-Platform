import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/auth-shell";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";

export const metadata: Metadata = { title: "تعیین رمز جدید", description: "تعیین رمز عبور جدید برای حساب نمایشی پرده." };

export default function ResetPasswordPage() {
  return (
    <AuthShell title="یک رمز تازه بسازید" description="رمز جدید باید قوی باشد و با رمزهای قبلی متفاوت باشد.">
      <ResetPasswordForm />
    </AuthShell>
  );
}
