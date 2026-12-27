import type { Metadata } from "next";
import { ReviewsManager } from "@/features/admin/reviews-manager";

export const metadata: Metadata = { title: "مدیریت نظرات" };

export default function AdminReviewsPage() {
  return <ReviewsManager />;
}
