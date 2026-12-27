import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  CONTENT_STATUS_LABELS,
  REVIEW_STATUS_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
  USER_STATUS_LABELS,
} from "@/lib/constants";

type StatusValue = keyof typeof CONTENT_STATUS_LABELS | keyof typeof REVIEW_STATUS_LABELS | keyof typeof USER_STATUS_LABELS | keyof typeof SUBSCRIPTION_STATUS_LABELS | "draft" | "scheduled" | "sent" | "pending" | "approved" | "rejected" | "hidden" | "active" | "suspended" | "expired" | "cancelled" | "trial";

const labels: Record<string, string> = {
  ...CONTENT_STATUS_LABELS,
  ...REVIEW_STATUS_LABELS,
  ...USER_STATUS_LABELS,
  ...SUBSCRIPTION_STATUS_LABELS,
  sent: "ارسال‌شده",
};

function variantFor(status: string): BadgeProps["variant"] {
  if (["published", "approved", "active", "sent"].includes(status)) return "success";
  if (["pending", "scheduled", "trial"].includes(status)) return "warning";
  if (["rejected", "suspended", "expired", "cancelled"].includes(status)) return "danger";
  if (["hidden", "draft"].includes(status)) return "secondary";
  return "secondary";
}

export function StatusBadge({ status }: { status: StatusValue | string }) {
  return <Badge variant={variantFor(status)}>{labels[status] ?? status}</Badge>;
}
