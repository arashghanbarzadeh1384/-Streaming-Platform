import type { Metadata } from "next";
import { PlansContent } from "@/features/subscriptions/plans-content";

export const metadata: Metadata = {
  title: "اشتراک‌ها و پلن‌ها",
  description: "پلن‌های اشتراک پرده را مقایسه کنید و پلن مناسب خود را انتخاب کنید.",
};

export default function PlansPage() {
  return <PlansContent />;
}
