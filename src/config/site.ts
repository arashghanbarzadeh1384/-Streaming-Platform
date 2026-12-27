export const siteConfig = {
  name: "پرده",
  nameEn: "PARDEH",
  tagline: "دنیای قصه‌ها، یک پرده بالاتر",
  description:
    "پرده؛ پلتفرم تماشای آنلاین فیلم و سریال با تجربه‌ای سینمایی، فارسی و بدون مرز.",
  url: "https://pardeh.example",
  locale: "fa-IR",
  supportEmail: "hello@pardeh.example",
} as const;

export const publicNavigation = [
  { href: "/", label: "خانه" },
  { href: "/browse", label: "کاوش" },
  { href: "/my-list", label: "لیست من" },
  { href: "/plans", label: "اشتراک‌ها" },
] as const;
