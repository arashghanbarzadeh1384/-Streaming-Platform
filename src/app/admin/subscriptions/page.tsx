import type { Metadata } from "next";
import { SubscriptionsManager } from "@/features/admin/subscriptions-manager";

export const metadata: Metadata = { title: "مدیریت اشتراک‌ها" };

export default function AdminSubscriptionsPage() {
  return <SubscriptionsManager />;
}
