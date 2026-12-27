import type { Metadata } from "next";
import { GenresManager } from "@/features/admin/genres-manager";

export const metadata: Metadata = { title: "مدیریت ژانرها" };
export default function AdminGenresPage() { return <GenresManager />; }
