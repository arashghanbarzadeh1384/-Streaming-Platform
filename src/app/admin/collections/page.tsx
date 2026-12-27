import type { Metadata } from "next";
import { CollectionsManager } from "@/features/admin/collections-manager";

export const metadata: Metadata = { title: "مدیریت مجموعه‌ها" };
export default function AdminCollectionsPage() { return <CollectionsManager />; }
