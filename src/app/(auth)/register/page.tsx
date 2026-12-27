import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/auth-shell";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata: Metadata = { title: "ثبت‌نام", description: "ساخت حساب نمایشی در پرده." };

export default function RegisterPage() {
  return (
    <AuthShell title="به پرده خوش آمدید" description="حساب نمایشی خود را بسازید و دنیای قصه‌ها را کشف کنید.">
      <RegisterForm />
    </AuthShell>
  );
}
