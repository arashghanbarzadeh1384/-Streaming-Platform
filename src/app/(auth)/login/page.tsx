import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/auth-shell";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "ورود", description: "ورود به حساب نمایشی پرده." };

export default function LoginPage() {
  return (
    <AuthShell title="خوش برگشتید" description="وارد حساب پرده شوید و تماشا را از همان‌جایی که رها کردید ادامه دهید.">
      <LoginForm />
    </AuthShell>
  );
}
