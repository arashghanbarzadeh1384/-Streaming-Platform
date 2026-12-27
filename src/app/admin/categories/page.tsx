import type { Metadata } from "next";
import { CategoriesManager } from "@/features/admin/categories-manager";

export const metadata: Metadata = { title: "مدیریت دسته‌بندی‌ها" };
export default function AdminCategoriesPage() { return <CategoriesManager />; }
