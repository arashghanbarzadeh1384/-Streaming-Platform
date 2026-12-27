"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";

export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <ErrorState
        className="w-full max-w-xl"
        title="مشکلی در نمایش این صفحه پیش آمد"
        description="یک خطای غیرمنتظره در رابط کاربری رخ داد. می‌توانید دوباره تلاش کنید یا به صفحه اصلی برگردید."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={reset}><RotateCcw /> تلاش دوباره</Button>
            <Button variant="secondary" asChild><Link href="/">بازگشت به صفحه اصلی</Link></Button>
          </div>
        }
      />
    </main>
  );
}
