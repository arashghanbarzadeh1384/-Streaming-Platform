import { format, formatDistanceToNow } from "date-fns";
import { faIR } from "date-fns/locale";

const persianNumber = new Intl.NumberFormat("fa-IR");

export function formatNumber(value: number) {
  return persianNumber.format(value);
}

export function formatCurrency(value: number) {
  return `${persianNumber.format(value)} تومان`;
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${persianNumber.format(mins)} دقیقه`;
  return `${persianNumber.format(hours)} ساعت${mins ? ` و ${persianNumber.format(mins)} دقیقه` : ""}`;
}

export function formatClock(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatDate(value: string | Date, pattern = "d MMMM yyyy") {
  return format(new Date(value), pattern, { locale: faIR });
}

export function formatRelative(value: string | Date) {
  return formatDistanceToNow(new Date(value), { addSuffix: true, locale: faIR });
}

export function formatCompact(value: number) {
  if (value >= 1_000_000) return `${persianNumber.format(Number((value / 1_000_000).toFixed(1)))} میلیون`;
  if (value >= 1_000) return `${persianNumber.format(Number((value / 1_000).toFixed(1)))} هزار`;
  return persianNumber.format(value);
}
