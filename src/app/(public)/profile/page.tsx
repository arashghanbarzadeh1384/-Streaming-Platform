import type { Metadata } from "next";
import { ProfileContent } from "@/features/profiles/profile-content";

export const metadata: Metadata = { title: "پروفایل و تنظیمات", description: "مدیریت پروفایل‌ها، سلیقه تماشا و تاریخچه حساب در پرده." };

export default function ProfilePage() {
  return <ProfileContent />;
}
