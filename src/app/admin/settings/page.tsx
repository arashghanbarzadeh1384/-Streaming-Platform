import type { Metadata } from "next";
import { SettingsManager } from "@/features/admin/settings-manager";

export const metadata: Metadata = { title: "تنظیمات" };

export default function AdminSettingsPage() {
  return <SettingsManager />;
}
