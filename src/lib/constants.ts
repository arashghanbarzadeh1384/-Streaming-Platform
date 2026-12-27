export const CONTENT_TYPE_LABELS = {
  movie: "فیلم",
  series: "سریال",
} as const;

export const CONTENT_STATUS_LABELS = {
  published: "منتشرشده",
  draft: "پیش‌نویس",
  scheduled: "زمان‌بندی‌شده",
} as const;

export const REVIEW_STATUS_LABELS = {
  pending: "در انتظار",
  approved: "تأییدشده",
  rejected: "ردشده",
  hidden: "پنهان",
} as const;

export const USER_STATUS_LABELS = {
  active: "فعال",
  suspended: "معلق",
} as const;

export const SUBSCRIPTION_STATUS_LABELS = {
  active: "فعال",
  expired: "منقضی",
  cancelled: "لغوشده",
  trial: "آزمایشی",
} as const;

export const AGE_RATINGS = ["+7", "+12", "+15", "+18", "همه سنین"] as const;
export const QUALITIES = ["4K HDR", "1080p", "720p"] as const;
export const LANGUAGES = ["فارسی", "انگلیسی", "عربی", "فرانسوی"] as const;
export const SUBTITLES = ["فارسی", "انگلیسی", "عربی"] as const;

export const DEMO_VIDEO_URL =
  "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

export const DEMO_VIDEO_FALLBACK =
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4";
