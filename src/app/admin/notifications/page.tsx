import type { Metadata } from "next";
import { NotificationsManager } from "@/features/admin/notifications-manager";

export const metadata: Metadata = { title: "مدیریت اعلان‌ها" };

export default function AdminNotificationsPage() {
  return <NotificationsManager />;
}
