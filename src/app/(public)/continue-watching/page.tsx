import type { Metadata } from "next";
import { ContinueWatchingContent } from "@/features/catalog/continue-watching-content";

export const metadata: Metadata = {
  title: "ادامه تماشا",
  description: "تماشای فیلم‌ها و سریال‌ها را از همان‌جایی که رها کردید ادامه دهید.",
};

export default function ContinueWatchingPage() {
  return <ContinueWatchingContent />;
}
