import type { Metadata } from "next";
import { AnalyticsContent } from "@/features/admin/analytics-content";

export const metadata: Metadata = { title: "تحلیل‌ها" };

export default function AdminAnalyticsPage() {
  return <AnalyticsContent />;
}
