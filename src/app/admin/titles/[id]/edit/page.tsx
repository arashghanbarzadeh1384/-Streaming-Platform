import type { Metadata } from "next";
import { TitleForm } from "@/features/admin/title-form";

export const metadata: Metadata = { title: "ویرایش عنوان" };

export default async function EditTitlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TitleForm titleId={id} />;
}
