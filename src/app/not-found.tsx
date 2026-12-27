import Link from "next/link";
import { Clapperboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <EmptyState
        icon={Clapperboard}
        title="این صحنه در پرده پیدا نشد"
        description="نشانی واردشده وجود ندارد یا ممکن است محتوا جابه‌جا شده باشد. از کاتالوگ شروع کنید."
        className="w-full max-w-xl"
        action={<Button asChild><Link href="/browse">رفتن به کاتالوگ</Link></Button>}
      />
    </main>
  );
}
