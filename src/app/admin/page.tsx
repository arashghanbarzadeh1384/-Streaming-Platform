import type { Metadata } from "next";
import { AdminOverviewContent } from "@/features/admin/overview-content";

export const metadata: Metadata = { title: "داشبورد" };

export default function AdminOverviewPage() {
  return <AdminOverviewContent />;
}
