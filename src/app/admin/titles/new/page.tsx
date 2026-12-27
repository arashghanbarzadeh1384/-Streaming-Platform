import type { Metadata } from "next";
import { TitleForm } from "@/features/admin/title-form";

export const metadata: Metadata = { title: "افزودن عنوان" };

export default function NewTitlePage() {
  return <TitleForm />;
}
