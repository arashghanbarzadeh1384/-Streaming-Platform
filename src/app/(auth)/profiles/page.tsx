import type { Metadata } from "next";
import { ProfilePicker } from "@/features/profiles/profile-picker";

export const metadata: Metadata = { title: "انتخاب پروفایل", description: "پروفایل تماشای خود را در پرده انتخاب کنید." };

export default function ProfilesPage() {
  return <ProfilePicker />;
}
