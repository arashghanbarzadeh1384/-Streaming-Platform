import type {
  AdminSettings,
  NotificationItem,
  Person,
  Plan,
  Review,
  Subscription,
  User,
  UserProfile,
} from "@/types";

const avatars = Array.from({ length: 8 }, (_, index) => `/images/avatars/avatar-${index + 1}.svg`);

function profilesFor(index: number, name: string): UserProfile[] {
  const first = name.split(" ")[0];
  return [
    { id: `p-${index}-1`, name: first, avatar: avatars[index % avatars.length], kids: false, language: "fa", autoplay: true, quality: "auto", subtitles: true },
    { id: `p-${index}-2`, name: index % 3 === 0 ? "کودکان" : "پروفایل دوم", avatar: avatars[(index + 3) % avatars.length], kids: index % 3 === 0, language: "fa", autoplay: false, quality: "720p", subtitles: true },
  ];
}

const userNames = [
  "آرمین رضایی", "سارا محمدی", "نیما کریمی", "هستی احمدی", "پویا مرادی",
  "نگار سلطانی", "رضا قاسمی", "مریم حسینی", "کیانوش نادری", "الناز شریفی",
  "امید اکبری", "ترانه یوسفی", "سینا رحیمی", "آیدا صادقی", "فرهاد امینی",
];

export const users: User[] = userNames.map((name, index) => ({
  id: `u-${String(index + 1).padStart(2, "0")}`,
  name,
  email: `user${index + 1}@pardeh.example`,
  avatar: avatars[index % avatars.length],
  status: index === 6 || index === 13 ? "suspended" : "active",
  role: index === 0 ? "admin" : "member",
  joinedAt: `2026-${String((index % 9) + 1).padStart(2, "0")}-${String((index * 2) % 25 + 2).padStart(2, "0")}T09:00:00.000Z`,
  planId: index % 5 === 4 ? "plan-basic" : index % 3 === 0 ? "plan-premium" : "plan-standard",
  profiles: profilesFor(index + 1, name),
  watchMinutes: 180 + ((index * 137) % 2200),
  lastActive: `2026-12-${String(26 - (index % 8)).padStart(2, "0")}T${String(10 + (index % 10)).padStart(2, "0")}:30:00.000Z`,
}));

export const plans: Plan[] = [
  { id: "plan-basic", name: "پایه", description: "برای شروع یک تجربه سینمایی", price: 149_000, period: "monthly", quality: "720p", screens: 1, downloads: false, features: ["تماشا روی یک دستگاه", "کیفیت HD", "زیرنویس فارسی", "لغو در هر زمان"], popular: false, accent: "#7c8799" },
  { id: "plan-standard", name: "استاندارد", description: "محبوب‌ترین انتخاب خانواده‌ها", price: 249_000, period: "monthly", quality: "1080p", screens: 2, downloads: true, features: ["تماشا روی دو دستگاه هم‌زمان", "کیفیت Full HD", "دانلود آفلاین", "صدای فراگیر", "بدون تبلیغات"], popular: true, accent: "#f4b860" },
  { id: "plan-premium", name: "پریمیوم", description: "بالاترین کیفیت، بدون محدودیت", price: 399_000, period: "monthly", quality: "4K HDR", screens: 4, downloads: true, features: ["تماشا روی چهار دستگاه", "کیفیت 4K HDR", "دانلود نامحدود", "صدای Dolby Atmos", "دسترسی زودهنگام به اورجینال‌ها"], popular: false, accent: "#ff6b57" },
  { id: "plan-yearly", name: "سالانه پریمیوم", description: "دو ماه هدیه، یک سال تماشای بی‌وقفه", price: 3_990_000, period: "yearly", quality: "4K HDR", screens: 4, downloads: true, features: ["همه امکانات پریمیوم", "۲ ماه رایگان", "قیمت ثابت یک‌ساله", "پشتیبانی ویژه"], popular: false, accent: "#8b7cf6" },
];

export const subscriptions: Subscription[] = users.map((user, index) => {
  const plan = plans[index % 3];
  const status = index === 5 ? "expired" : index === 11 ? "cancelled" : index === 2 ? "trial" : "active";
  return {
    id: `sub-${String(index + 1).padStart(2, "0")}`,
    userId: user.id,
    planId: plan.id,
    status,
    startedAt: `2026-${String((index % 9) + 2).padStart(2, "0")}-${String((index % 20) + 3).padStart(2, "0")}`,
    expiresAt: status === "expired" ? "2026-11-30" : `2027-${String((index % 9) + 1).padStart(2, "0")}-${String((index % 20) + 5).padStart(2, "0")}`,
    autoRenew: status === "active" || status === "trial",
  };
});

export const reviews: Review[] = [
  { id: "rev-1", titleId: "t-01", userId: "u-02", rating: 5, text: "فضاسازی و بازی‌ها فوق‌العاده بود. تهرانِ این سریال دقیقاً همان شهری است که شب‌ها می‌شناسیم.", status: "approved", createdAt: "2026-12-24T18:20:00.000Z" },
  { id: "rev-2", titleId: "t-03", userId: "u-04", rating: 5, text: "برای یک اثر علمی‌تخیلی ایرانی واقعاً غافلگیرکننده بود. جلوه‌های ویژه در سطح جهانی.", status: "approved", createdAt: "2026-12-23T11:10:00.000Z" },
  { id: "rev-3", titleId: "t-21", userId: "u-07", rating: 4, text: "قصه کشش زیادی دارد، فقط قسمت‌های میانی کمی کند پیش می‌رود.", status: "pending", createdAt: "2026-12-25T09:15:00.000Z" },
  { id: "rev-4", titleId: "t-05", userId: "u-01", rating: 5, text: "کاوه یک حماسه واقعی است. موسیقی و طراحی صحنه را دوست داشتم.", status: "approved", createdAt: "2026-12-22T20:40:00.000Z" },
  { id: "rev-5", titleId: "t-24", userId: "u-09", rating: 5, text: "هر قسمت پایان‌بندی داشت که مجبور می‌شدم قسمت بعد را ببینم!", status: "approved", createdAt: "2026-12-25T22:05:00.000Z" },
  { id: "rev-6", titleId: "t-13", userId: "u-12", rating: 4, text: "داستان ساده اما دلنشین. بازی نقش‌های اصلی خیلی طبیعی بود.", status: "pending", createdAt: "2026-12-26T08:30:00.000Z" },
  { id: "rev-7", titleId: "t-17", userId: "u-06", rating: 2, text: "انتظار بیشتری داشتم. پایانش برای من قابل‌پیش‌بینی بود.", status: "rejected", createdAt: "2026-12-20T14:25:00.000Z" },
  { id: "rev-8", titleId: "t-22", userId: "u-10", rating: 5, text: "بهترین سریال جنایی امسال. بازی امیرحسین رستمی عالی بود.", status: "approved", createdAt: "2026-12-21T17:50:00.000Z" },
  { id: "rev-9", titleId: "t-19", userId: "u-14", rating: 4, text: "ایده موازی‌ها خیلی خوب اجرا شده بود، هرچند کمی پیچیده است.", status: "hidden", createdAt: "2026-12-19T10:00:00.000Z" },
  { id: "rev-10", titleId: "t-28", userId: "u-03", rating: 5, text: "برای تماشای خانوادگی عالیه. حس خوبی بعد از دیدنش داشتم.", status: "approved", createdAt: "2026-12-18T19:35:00.000Z" },
  { id: "rev-11", titleId: "t-10", userId: "u-15", rating: 4, text: "موسیقی متن فوق‌العاده‌ای داشت و فضای معمایی‌اش را دوست داشتم.", status: "pending", createdAt: "2026-12-26T12:45:00.000Z" },
  { id: "rev-12", titleId: "t-26", userId: "u-08", rating: 5, text: "کارآگاه دقیقاً همان چیزی است که سریال ایرانی کم داشت.", status: "approved", createdAt: "2026-12-23T16:15:00.000Z" },
];

export const people: Person[] = [
  { id: "person-1", name: "آرش صفایی", role: "director", biography: "کارگردان و فیلم‌نامه‌نویس با تمرکز بر تریلرهای شهری و روایت‌های معمایی.", image: avatars[0], birthYear: 1982, contentIds: ["t-01", "t-06", "t-12", "t-22", "t-27", "t-30"] },
  { id: "person-2", name: "مریم توکلی", role: "director", biography: "کارگردان درام‌های انسانی و عاشقانه‌هایی که با جزئیات زندگی روزمره ساخته می‌شوند.", image: avatars[1], birthYear: 1986, contentIds: ["t-02", "t-08", "t-13", "t-20", "t-25", "t-29"] },
  { id: "person-3", name: "پویا راد", role: "director", biography: "سازنده آثار علمی‌تخیلی با نگاه فلسفی به فناوری و آینده.", image: avatars[2], birthYear: 1989, contentIds: ["t-03", "t-07", "t-16", "t-19", "t-23", "t-24"] },
  { id: "person-4", name: "سینا ملکی", role: "director", biography: "کارگردان آثار حماسی و اکشن با تجربه تولید در مقیاس بزرگ.", image: avatars[3], birthYear: 1980, contentIds: ["t-05", "t-09", "t-15", "t-18", "t-21"] },
  { id: "person-5", name: "لیلا فرهمند", role: "director", biography: "کارگردان و تهیه‌کننده سریال‌های جنایی و معمایی.", image: avatars[4], birthYear: 1984, contentIds: ["t-11", "t-17", "t-26"] },
  { id: "person-6", name: "امیرحسین رستمی", role: "actor", biography: "بازیگر سینما و تلویزیون، شناخته‌شده برای نقش‌های پیچیده و چندلایه.", image: avatars[5], birthYear: 1985, contentIds: ["t-01", "t-22", "t-29"] },
  { id: "person-7", name: "هستی مهدوی", role: "actor", biography: "بازیگر جوان و مستعد که در نقش‌های دراماتیک درخشیده است.", image: avatars[6], birthYear: 1994, contentIds: ["t-01", "t-10", "t-17", "t-22", "t-29"] },
  { id: "person-8", name: "الناز راد", role: "actor", biography: "بازیگر نقش‌های علمی‌تخیلی و عاشقانه با حضور در چندین تولید اورجینال پرده.", image: avatars[7], birthYear: 1992, contentIds: ["t-07", "t-16", "t-19", "t-23"] },
  { id: "person-9", name: "سهیل آذری", role: "actor", biography: "بازیگر و صداپیشه با تجربه در نقش‌های اکشن و درام.", image: avatars[0], birthYear: 1988, contentIds: ["t-03", "t-16", "t-19", "t-23"] },
  { id: "person-10", name: "پریسا وفایی", role: "actor", biography: "بازیگر باسابقه تئاتر و سینما با نقش‌آفرینی‌های به‌یادماندنی.", image: avatars[1], birthYear: 1979, contentIds: ["t-05", "t-11", "t-20", "t-21"] },
  { id: "person-11", name: "داریوش مهرآیین", role: "actor", biography: "از چهره‌های شناخته‌شده سینمای ایران با بیش از سه دهه فعالیت.", image: avatars[2], birthYear: 1974, contentIds: ["t-05", "t-11", "t-20", "t-21"] },
  { id: "person-12", name: "مهتاب رضایی", role: "actor", biography: "بازیگر فیلم‌های عاشقانه و درام‌های اجتماعی.", image: avatars[3], birthYear: 1991, contentIds: ["t-04", "t-13", "t-25"] },
  { id: "person-13", name: "سام درخشان", role: "actor", biography: "بازیگر کمدی و درام با حس طنز طبیعی.", image: avatars[4], birthYear: 1987, contentIds: ["t-06", "t-12", "t-24", "t-30"] },
  { id: "person-14", name: "نگار افشاری", role: "writer", biography: "فیلم‌نامه‌نویس و نمایشنامه‌نویس با تمرکز بر درام‌های روان‌شناختی.", image: avatars[5], birthYear: 1989, contentIds: ["t-02", "t-10", "t-17"] },
  { id: "person-15", name: "بهرام کیانی", role: "producer", biography: "تهیه‌کننده و مدیر تولید چندین اثر پرمخاطب پرده.", image: avatars[6], birthYear: 1978, contentIds: ["t-01", "t-06", "t-26", "t-30"] },
  { id: "person-16", name: "نازنین بهرامی", role: "writer", biography: "نویسنده و کارگردان داستان‌های خانوادگی و عاشقانه.", image: avatars[7], birthYear: 1990, contentIds: ["t-04", "t-14", "t-28"] },
];

export const notifications: NotificationItem[] = [
  { id: "notif-1", title: "سیگنال از امروز در دسترس است", description: "همه قسمت‌های سریال اورجینال جدید پرده را همین حالا تماشا کنید.", audience: "all", status: "sent", scheduledAt: "2026-12-25T18:00:00.000Z", createdAt: "2026-12-24T10:00:00.000Z" },
  { id: "notif-2", title: "آخر هفته، سه فیلم پیشنهادی", description: "مجموعه تازه پیشنهاد آخر هفته با ۶ عنوان منتخب منتشر شد.", audience: "subscribers", status: "sent", scheduledAt: "2026-12-24T12:00:00.000Z", createdAt: "2026-12-23T09:00:00.000Z" },
  { id: "notif-3", title: "یادآوری پایان اشتراک", description: "اشتراک شما تا سه روز دیگر به پایان می‌رسد. برای تمدید برنامه‌ریزی کنید.", audience: "subscribers", status: "scheduled", scheduledAt: "2026-12-28T09:00:00.000Z", createdAt: "2026-12-26T08:00:00.000Z" },
  { id: "notif-4", title: "عرضه ویژه سال نو", description: "با کد NOWRUZ از تخفیف ویژه اشتراک سالانه بهره‌مند شوید.", audience: "all", status: "draft", scheduledAt: "2027-03-18T09:00:00.000Z", createdAt: "2026-12-26T11:30:00.000Z" },
  { id: "notif-5", title: "تازه‌ها برای کوچک‌ترها", description: "مجموعه جدید انیمیشن و برنامه‌های کودکانه به پرده اضافه شد.", audience: "kids", status: "sent", scheduledAt: "2026-12-20T10:00:00.000Z", createdAt: "2026-12-19T15:00:00.000Z" },
  { id: "notif-6", title: "به پرده خوش آمدید", description: "راهنمای شروع تماشا و معرفی اورجینال‌های پرده.", audience: "new-users", status: "scheduled", scheduledAt: "2026-12-30T08:00:00.000Z", createdAt: "2026-12-26T13:00:00.000Z" },
];

export const defaultSettings: AdminSettings = {
  brandName: "پرده",
  tagline: "دنیای قصه‌ها، یک پرده بالاتر",
  supportEmail: "hello@pardeh.example",
  defaultLanguage: "fa",
  defaultTheme: "dark",
  adminName: "مدیر پرده",
  adminEmail: "admin@pardeh.example",
  defaultQuality: "4K HDR",
  autoplay: true,
  subtitles: true,
  seoTitle: "پرده | تماشای آنلاین فیلم و سریال",
  seoDescription: "پلتفرم تماشای آنلاین فیلم و سریال با تجربه‌ای سینمایی و فارسی.",
  homepageSections: [
    { id: "continue", label: "ادامه تماشا", visible: true },
    { id: "trending", label: "داغ‌ترین‌ها", visible: true },
    { id: "movies", label: "فیلم‌های محبوب", visible: true },
    { id: "series", label: "سریال‌های محبوب", visible: true },
    { id: "recent", label: "تازه‌ها", visible: true },
    { id: "recommended", label: "پیشنهاد پرده", visible: true },
    { id: "exclusive", label: "پرده اورجینال", visible: true },
    { id: "collections", label: "مجموعه‌های منتخب", visible: true },
  ],
  notifications: { email: true, push: true, product: false },
};

export const userGrowth = [
  { month: "فروردین", users: 4200, watchHours: 18400 },
  { month: "اردیبهشت", users: 5100, watchHours: 22100 },
  { month: "خرداد", users: 6400, watchHours: 28900 },
  { month: "تیر", users: 7800, watchHours: 34600 },
  { month: "مرداد", users: 9200, watchHours: 41800 },
  { month: "شهریور", users: 10800, watchHours: 48600 },
  { month: "مهر", users: 12600, watchHours: 55200 },
  { month: "آبان", users: 14900, watchHours: 63800 },
  { month: "آذر", users: 17800, watchHours: 74100 },
  { month: "دی", users: 21400, watchHours: 88600 },
];

export const watchTrend = [
  { day: "شنبه", hours: 8200, mobile: 4900, tv: 3300 },
  { day: "یکشنبه", hours: 9100, mobile: 5300, tv: 3800 },
  { day: "دوشنبه", hours: 7800, mobile: 4600, tv: 3200 },
  { day: "سه‌شنبه", hours: 8600, mobile: 5100, tv: 3500 },
  { day: "چهارشنبه", hours: 10400, mobile: 5900, tv: 4500 },
  { day: "پنجشنبه", hours: 14200, mobile: 7600, tv: 6600 },
  { day: "جمعه", hours: 15600, mobile: 8200, tv: 7400 },
];

export const recentActivity = [
  { id: "act-1", type: "publish", text: "سریال «سیگنال» منتشر شد", time: "۲۵ دقیقه پیش" },
  { id: "act-2", type: "review", text: "نظر جدید برای «سیگنال» ثبت شد", time: "۴۰ دقیقه پیش" },
  { id: "act-3", type: "user", text: "کاربر جدید «آیدا صادقی» ثبت‌نام کرد", time: "۱ ساعت پیش" },
  { id: "act-4", type: "edit", text: "اطلاعات «تهران، نیمه‌شب» ویرایش شد", time: "۲ ساعت پیش" },
  { id: "act-5", type: "subscription", text: "اشتراک پریمیوم برای «نیما کریمی» فعال شد", time: "۳ ساعت پیش" },
  { id: "act-6", type: "collection", text: "مجموعه «پیشنهاد آخر هفته» به‌روزرسانی شد", time: "۵ ساعت پیش" },
];
