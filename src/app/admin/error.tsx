"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      title="خطا در بارگذاری بخش مدیریت"
      description="نمایش این بخش با خطا مواجه شد. اطلاعات ذخیره‌شده شما تغییری نکرده است."
      action={<Button onClick={reset}><RotateCcw /> تلاش دوباره</Button>}
    />
  );
}
