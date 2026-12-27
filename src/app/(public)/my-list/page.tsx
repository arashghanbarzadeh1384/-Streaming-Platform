import type { Metadata } from "next";
import { MyListContent } from "@/features/catalog/my-list-content";

export const metadata: Metadata = {
  title: "لیست من",
  description: "فیلم‌ها و سریال‌های ذخیره‌شده در لیست شخصی شما.",
};

export default function MyListPage() {
  return <MyListContent />;
}
