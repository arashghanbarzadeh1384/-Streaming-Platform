import type { Category, Collection, Episode, Genre, Season, Title } from "@/types";
import { DEMO_VIDEO_URL } from "@/lib/constants";

export const genres: Genre[] = [
  { id: "g-action", name: "اکشن", slug: "action", description: "هیجان، تعقیب و لحظه‌های نفس‌گیر", artwork: "/images/backdrops/backdrop-01.svg", color: "#ff7043" },
  { id: "g-drama", name: "درام", slug: "drama", description: "قصه‌های انسانی که در ذهن می‌مانند", artwork: "/images/backdrops/backdrop-02.svg", color: "#e5b567" },
  { id: "g-thriller", name: "معمایی", slug: "mystery", description: "رازها، معماها و پایان‌های غافلگیرکننده", artwork: "/images/backdrops/backdrop-03.svg", color: "#7c83fd" },
  { id: "g-scifi", name: "علمی‌تخیلی", slug: "sci-fi", description: "آینده‌ای نزدیک‌تر از آنچه فکر می‌کنید", artwork: "/images/backdrops/backdrop-04.svg", color: "#38bdf8" },
  { id: "g-comedy", name: "کمدی", slug: "comedy", description: "خنده‌های گرم برای شب‌های طولانی", artwork: "/images/backdrops/backdrop-05.svg", color: "#fbbf24" },
  { id: "g-crime", name: "جنایی", slug: "crime", description: "پرونده‌هایی در مرز تاریکی و حقیقت", artwork: "/images/backdrops/backdrop-06.svg", color: "#f87171" },
  { id: "g-romance", name: "عاشقانه", slug: "romance", description: "دل‌بستگی‌هایی که مسیرشان آسان نیست", artwork: "/images/backdrops/backdrop-07.svg", color: "#fb7185" },
  { id: "g-history", name: "تاریخی", slug: "history", description: "روایت‌های ماندگار از روزگاران دور", artwork: "/images/backdrops/backdrop-08.svg", color: "#d6b36a" },
  { id: "g-documentary", name: "مستند", slug: "documentary", description: "نگاه تازه به جهان واقعی", artwork: "/images/backdrops/backdrop-09.svg", color: "#34d399" },
  { id: "g-family", name: "خانوادگی", slug: "family", description: "قصه‌هایی برای تماشای کنار هم", artwork: "/images/backdrops/backdrop-10.svg", color: "#60a5fa" },
];

export const categories: Category[] = [
  { id: "cat-originals", name: "پرده اورجینال", slug: "pardeh-originals", description: "تولیدات اختصاصی پرده", image: "/images/backdrops/backdrop-01.svg", order: 1, active: true, featured: true },
  { id: "cat-trending", name: "داغ‌ترین‌ها", slug: "trending", description: "پرتماشاترین‌های این هفته", image: "/images/backdrops/backdrop-02.svg", order: 2, active: true, featured: true },
  { id: "cat-award", name: "برنده‌جوایز", slug: "award-winning", description: "آثار تحسین‌شده منتقدان", image: "/images/backdrops/backdrop-03.svg", order: 3, active: true, featured: false },
  { id: "cat-weekend", name: "آخر هفته", slug: "weekend", description: "انتخاب‌های بی‌نقص برای تعطیلات", image: "/images/backdrops/backdrop-04.svg", order: 4, active: true, featured: true },
  { id: "cat-family", name: "خانواده", slug: "family", description: "تماشای جمعی برای همه سنین", image: "/images/backdrops/backdrop-05.svg", order: 5, active: true, featured: false },
  { id: "cat-classic", name: "کلاسیک‌ها", slug: "classics", description: "فیلم‌هایی که هرگز کهنه نمی‌شوند", image: "/images/backdrops/backdrop-06.svg", order: 6, active: true, featured: false },
  { id: "cat-world", name: "سینمای جهان", slug: "world-cinema", description: "داستان‌هایی از سراسر دنیا", image: "/images/backdrops/backdrop-07.svg", order: 7, active: true, featured: false },
  { id: "cat-short", name: "کوتاه و خاص", slug: "short-and-special", description: "تجربه‌های کوتاه اما فراموش‌نشدنی", image: "/images/backdrops/backdrop-08.svg", order: 8, active: false, featured: false },
];

type TitleSeed = Omit<Title, "id" | "slug" | "poster" | "backdrop" | "trailerUrl" | "releaseDate" | "releaseYear" | "runtime" | "ageRating" | "rating" | "genres" | "categories" | "cast" | "director" | "creators" | "productionCompany" | "country" | "languages" | "subtitles" | "quality" | "status" | "featured" | "exclusive" | "trendingScore" | "popularity" | "views" | "watchHours" | "createdAt" | "seoTitle" | "seoDescription" | "seasons"> & {
  year: number;
  runtime: number;
  rating: number;
  genres: string[];
  featured?: boolean;
  exclusive?: boolean;
  trending?: number;
  views?: number;
  age?: string;
  quality?: string;
  status?: Title["status"];
  cast?: string[];
  director?: string;
  creators?: string[];
  company?: string;
  country?: string;
  seasons?: { titles: string[]; year: number }[];
};

const movieSeeds: TitleSeed[] = [
  { title: "تهران، نیمه‌شب", originalTitle: "Tehran Noir", type: "movie", year: 2025, runtime: 124, rating: 8.7, genres: ["g-crime", "g-thriller", "g-drama"], featured: true, exclusive: true, trending: 98, views: 3_240_000, age: "+15", cast: ["امیرحسین رستمی", "هستی مهدوی", "کامران اکبری"], director: "آرش صفایی", company: "پرده استودیو", description: "در تهرانِ بی‌خواب، یک بازپرس بازنشسته برای یافتن دختر گم‌شده‌اش وارد شبکه‌ای از رازهای خانوادگی می‌شود؛ شهری که هیچ‌کس تمام حقیقت را نمی‌گوید.", shortDescription: "یک معمای شهری در دل شب‌های تهران." },
  { title: "آخرین فریم", originalTitle: "The Last Frame", type: "movie", year: 2024, runtime: 118, rating: 8.4, genres: ["g-drama", "g-thriller"], trending: 88, views: 2_150_000, age: "+12", cast: ["نگار افشاری", "بهرام کیانی", "سارا نیک‌پور"], director: "مریم توکلی", company: "نورفیلم", description: "تدوینگر یک فیلم ناتمام، در قاب‌های باقی‌مانده نشانه‌هایی از یک حقیقت پنهان پیدا می‌کند و تصمیم می‌گیرد آخرین صحنه را خودش بسازد.", shortDescription: "هر قاب، تکه‌ای از یک راز است." },
  { title: "مدار ۹", originalTitle: "Orbit 9", type: "movie", year: 2026, runtime: 132, rating: 8.9, genres: ["g-scifi", "g-action"], featured: true, exclusive: true, trending: 96, views: 4_120_000, age: "+15", cast: ["سهیل آذری", "لیلا فرهمند", "آرمان قاسمی"], director: "پویا راد", company: "پرده استودیو", description: "خدمه ایستگاه تحقیقاتی مدار ۹ پس از دریافت سیگنالی ناشناخته متوجه می‌شوند مأموریتشان از ابتدا چیز دیگری بوده است.", shortDescription: "در فاصله ۴۰۰ کیلومتری زمین، هیچ‌کس تنها نیست." },
  { title: "جزر و مد خاموش", originalTitle: "Silent Tide", type: "movie", year: 2023, runtime: 109, rating: 8.1, genres: ["g-drama", "g-romance"], trending: 76, views: 1_480_000, age: "+12", cast: ["مهتاب رضایی", "حامد شریفی", "آیدا کریمی"], director: "نازنین بهرامی", company: "موج نو", description: "دو غریبه در یک شهر ساحلی کوچک، درست پیش از طوفانی بزرگ، فرصتی برای بازسازی زندگی‌های شکسته‌شان پیدا می‌کنند.", shortDescription: "آرامش، پیش از طوفان." },
  { title: "کاوه", originalTitle: "Kaveh", type: "movie", year: 2025, runtime: 141, rating: 8.8, genres: ["g-history", "g-action", "g-drama"], featured: true, exclusive: true, trending: 94, views: 3_860_000, age: "+15", cast: ["داریوش مهرآیین", "پریسا وفایی", "فرهاد نادری"], director: "سینا ملکی", company: "آفرینش", description: "روایت حماسی یک آهنگر جوان در روزگاری که امپراتوری‌ها فرو می‌ریزند و افسانه‌ها از دل خاکستر متولد می‌شوند.", shortDescription: "حماسه‌ای که با یک شمشیر آغاز شد." },
  { title: "خط نیمه‌شب", originalTitle: "Midnight Line", type: "movie", year: 2024, runtime: 105, rating: 8.2, genres: ["g-thriller", "g-crime"], trending: 84, views: 1_920_000, age: "+15", cast: ["رضا شفق", "مینا پناهی", "سام درخشان"], director: "آرش صفایی", company: "نورفیلم", description: "راننده آخرین متروی شب، مسافری را می‌بیند که سال‌ها پیش ناپدید شده بود. حالا هر ایستگاه او را به گذشته‌ای دورتر می‌برد.", shortDescription: "آخرین ایستگاه، آغاز ماجراست." },
  { title: "شهر شیشه‌ای", originalTitle: "The Glass City", type: "movie", year: 2025, runtime: 116, rating: 8.5, genres: ["g-scifi", "g-thriller"], trending: 90, views: 2_680_000, age: "+12", cast: ["الناز راد", "امید ملکی", "شیرین آذر"], director: "پویا راد", company: "پرده استودیو", description: "در شهری که همه چیز شفاف است، یک معمار متوجه می‌شود دیوارهای نامرئی زندگی‌اش را کسی دیگر طراحی کرده است.", shortDescription: "هیچ رازی در شهر شیشه‌ای پنهان نمی‌ماند." },
  { title: "آن‌سوی تپه‌ها", originalTitle: "Beyond Dune", type: "movie", year: 2022, runtime: 121, rating: 7.9, genres: ["g-drama", "g-family"], trending: 62, views: 980_000, age: "+7", cast: ["کیانوش صبوری", "ترانه مهر", "آوا رحیمی"], director: "مریم توکلی", company: "آفرینش", description: "دو خواهر و برادر برای پیدا کردن نقشه گنج پدربزرگشان راهی سفری می‌شوند که آن‌ها را به ریشه‌های خودشان می‌رساند.", shortDescription: "سفری برای پیدا کردن خانه." },
  { title: "افق سرخ", originalTitle: "Red Horizon", type: "movie", year: 2024, runtime: 128, rating: 8.0, genres: ["g-action", "g-scifi"], trending: 80, views: 2_040_000, age: "+15", cast: ["آرمان قاسمی", "نازنین شکیبا", "بابک رستگار"], director: "سینا ملکی", company: "موج نو", description: "خلبان یک مأموریت نجات در سیاره‌ای دور، باید میان نجات خدمه و برگشتن به خانه یکی را انتخاب کند.", shortDescription: "آخرین پرواز، تنها راه بازگشت است." },
  { title: "پژواک‌ها", originalTitle: "Echoes", type: "movie", year: 2023, runtime: 112, rating: 8.3, genres: ["g-thriller", "g-drama"], trending: 78, views: 1_560_000, age: "+12", cast: ["هستی مهدوی", "کامران اکبری", "نیکا امینی"], director: "نازنین بهرامی", company: "نورفیلم", description: "یک روان‌شناس صداهایی را ضبط می‌کند که متعلق به آینده‌اند؛ اما هر پیش‌بینی، زندگی او را به خطر می‌اندازد.", shortDescription: "صدای فردا، امروز شنیده می‌شود." },
  { title: "معمار", originalTitle: "The Architect", type: "movie", year: 2021, runtime: 137, rating: 8.6, genres: ["g-drama", "g-history"], trending: 70, views: 1_320_000, age: "+12", cast: ["داریوش مهرآیین", "پریسا وفایی", "مجید فرهمند"], director: "لیلا فرهمند", company: "آفرینش", description: "زندگی یک معمار برجسته در سال‌های پرتلاطم دهه پنجاه؛ مردی که می‌خواست شهری بسازد که در آن هیچ‌کس گم نشود.", shortDescription: "شهری که از رویا ساخته شد." },
  { title: "باد شمال", originalTitle: "North Wind", type: "movie", year: 2022, runtime: 108, rating: 7.8, genres: ["g-thriller", "g-action"], trending: 60, views: 860_000, age: "+15", cast: ["فرهاد نادری", "لیلا فرهمند", "سام درخشان"], director: "آرش صفایی", company: "پرده استودیو", description: "یک خبرنگار در جاده‌های برفی شمال، به مأموریتی می‌رسد که ظاهراً برای او نوشته نشده بود.", shortDescription: "در دل برف، حقیقت یخ نمی‌زند." },
  { title: "هفت نامه", originalTitle: "Seven Letters", type: "movie", year: 2025, runtime: 103, rating: 8.1, genres: ["g-romance", "g-drama"], trending: 82, views: 1_760_000, age: "+12", cast: ["مهتاب رضایی", "حامد شریفی", "ترانه مهر"], director: "مریم توکلی", company: "موج نو", description: "هفت نامه بی‌امضا در طول ده سال، دو نفر را به هم نزدیک می‌کند؛ بدون آنکه بدانند هر دو در یک ساختمان زندگی می‌کنند.", shortDescription: "عاشقانه‌ای در هفت نامه." },
  { title: "بعد از باران", originalTitle: "After Rain", type: "movie", year: 2023, runtime: 97, rating: 8.0, genres: ["g-drama", "g-family"], trending: 64, views: 720_000, age: "+7", cast: ["آوا رحیمی", "کیانوش صبوری", "سارا نیک‌پور"], director: "نازنین بهرامی", company: "آفرینش", description: "یک خانواده پس از سیل، خانه‌ای قدیمی را بازسازی می‌کنند و در دیوارهای آن خاطراتی پیدا می‌کنند که سال‌ها پنهان مانده بود.", shortDescription: "خانه‌ای که خاطره‌ها را نگه داشت." },
  { title: "نگهبان", originalTitle: "The Keeper", type: "movie", year: 2024, runtime: 114, rating: 7.7, genres: ["g-action", "g-thriller"], trending: 68, views: 1_120_000, age: "+15", cast: ["بابک رستگار", "نازنین شکیبا", "رضا شفق"], director: "سینا ملکی", company: "نورفیلم", description: "محافظ یک موزه پس از سرقت مرموزترین اثر تاریخی، مجبور می‌شود از مهارت‌های فراموش‌شده‌اش استفاده کند.", shortDescription: "از یک اثر، بیشتر از یک اثر محافظت می‌کند." },
  { title: "قلب نئون", originalTitle: "Neon Heart", type: "movie", year: 2026, runtime: 106, rating: 8.2, genres: ["g-romance", "g-scifi"], trending: 86, views: 2_260_000, age: "+12", cast: ["الناز راد", "سهیل آذری", "مینا پناهی"], director: "پویا راد", company: "پرده استودیو", description: "در شهری که احساسات با تراشه‌های حافظه فروخته می‌شوند، دو غریبه تصمیم می‌گیرند عاشق شدن را بدون هیچ کمکی تجربه کنند.", shortDescription: "عشقی که با هیچ تراشه‌ای ساخته نمی‌شود." },
  { title: "آینه تاریک", originalTitle: "Dark Mirror", type: "movie", year: 2022, runtime: 119, rating: 8.5, genres: ["g-thriller", "g-mystery"], trending: 74, views: 1_440_000, age: "+15", cast: ["کامران اکبری", "هستی مهدوی", "نیکا امینی"], director: "لیلا فرهمند", company: "موج نو", description: "یک پلیس در آستانه بازنشستگی، نسخه‌ای از خودش را در آینه می‌بیند که مرتکب جنایتی شده است.", shortDescription: "هر آینه، یک حقیقت را پنهان می‌کند." },
  { title: "قله", originalTitle: "The Summit", type: "movie", year: 2024, runtime: 110, rating: 8.3, genres: ["g-drama", "g-action"], trending: 72, views: 1_380_000, age: "+12", cast: ["فرهاد نادری", "آیدا کریمی", "کیانوش صبوری"], director: "سینا ملکی", company: "آفرینش", description: "دو کوهنورد در ارتفاع هشت هزار متری، درست زیر قله، با انتخابی روبه‌رو می‌شوند که هیچ کتابی برایش راه‌حلی ندارد.", shortDescription: "بالاتر از ابرها، فقط انتخاب می‌ماند." },
  { title: "موازی", originalTitle: "Parallel", type: "movie", year: 2025, runtime: 123, rating: 8.6, genres: ["g-scifi", "g-thriller"], trending: 92, views: 2_920_000, age: "+15", cast: ["سهیل آذری", "الناز راد", "امید ملکی"], director: "پویا راد", company: "پرده استودیو", description: "یک فیزیکدان راهی برای دیدن زندگی‌های دیگرش پیدا می‌کند، اما در هر نسخه، کسی که دوستش دارد در خطر است.", shortDescription: "در هر زندگی، یک انتخاب متفاوت." },
  { title: "آفتاب زمستان", originalTitle: "Winter Sun", type: "movie", year: 2021, runtime: 130, rating: 8.4, genres: ["g-romance", "g-drama"], trending: 58, views: 1_080_000, age: "+12", cast: ["پریسا وفایی", "داریوش مهرآیین", "ترانه مهر"], director: "مریم توکلی", company: "نورفیلم", description: "دو همسایه قدیمی در آخرین زمستان یک محله، فرصتی دوباره برای گفتن حرف‌هایی پیدا می‌کنند که سی سال نگفته‌اند.", shortDescription: "گرم‌ترین قصه در سردترین فصل." },
];

const seriesSeeds: TitleSeed[] = [
  { title: "کاروان آخر", originalTitle: "The Last Caravan", type: "series", year: 2024, runtime: 52, rating: 8.8, genres: ["g-history", "g-drama"], featured: true, exclusive: true, trending: 95, views: 3_420_000, age: "+15", cast: ["داریوش مهرآیین", "پریسا وفایی", "آرمان قاسمی"], director: "سینا ملکی", creators: ["سینا ملکی", "مریم توکلی"], company: "آفرینش", seasons: [{ year: 2024, titles: ["راه آغاز می‌شود", "چاه آب", "ستاره‌ای در شب", "عهد شتربان", "دروازه شرق"] }, { year: 2025, titles: ["خاکستر", "مسافر ناشناس", "شهر بی‌نام", "آخرین منزل"] }], description: "کاروانی از بازرگانان در مسیر جاده ابریشم، نامه‌ای را حمل می‌کنند که سرنوشت دو امپراتوری به آن وابسته است.", shortDescription: "سفری حماسی در جاده ابریشم." },
  { title: "بازی سایه", originalTitle: "Shadow Game", type: "series", year: 2025, runtime: 48, rating: 8.6, genres: ["g-crime", "g-thriller"], featured: true, exclusive: true, trending: 93, views: 3_120_000, age: "+15", cast: ["امیرحسین رستمی", "هستی مهدوی", "کامران اکبری"], director: "آرش صفایی", creators: ["آرش صفایی"], company: "پرده استودیو", seasons: [{ year: 2025, titles: ["مهره اول", "قانون سکوت", "شاهد بی‌نام", "حرکت اسب", "کیش و مات"] }, { year: 2026, titles: ["بازگشت", "دو رو", "خانه آینه", "آخرین حرکت"] }], description: "یک وکیل دادگستری و یک بازپرس جوان در پرونده‌ای گرفتار می‌شوند که هر سرنخ آن‌ها را به یک بازی خطرناک در بالاترین سطح شهر می‌رساند.", shortDescription: "در این بازی، برنده همیشه پنهان است." },
  { title: "رویابافت", originalTitle: "Dreamscape", type: "series", year: 2023, runtime: 45, rating: 8.5, genres: ["g-scifi", "g-thriller"], trending: 87, views: 2_540_000, age: "+12", cast: ["الناز راد", "سهیل آذری", "شیرین آذر"], director: "پویا راد", creators: ["پویا راد", "نازنین بهرامی"], company: "پرده استودیو", seasons: [{ year: 2023, titles: ["شروع", "اتاق قرمز", "بی‌وزنی", "مسافر", "بیداری"] }, { year: 2024, titles: ["لبه", "شهر خاموش", "پروانه", "لایه نهم"] }], description: "گروهی از محققان می‌توانند وارد رویای دیگران شوند، اما یکی از آن‌ها متوجه می‌شود رویای خودش را کسی دیگر کنترل می‌کند.", shortDescription: "وقتی خوابیدن خطرناک می‌شود." },
  { title: "سیگنال", originalTitle: "The Signal", type: "series", year: 2026, runtime: 50, rating: 8.7, genres: ["g-scifi", "g-thriller"], featured: true, exclusive: true, trending: 99, views: 4_360_000, age: "+15", cast: ["آرمان قاسمی", "لیلا فرهمند", "سام درخشان"], director: "پویا راد", creators: ["پویا راد"], company: "پرده استودیو", seasons: [{ year: 2026, titles: ["فرکانس ۱۰۸", "صدای برف", "اتاق بی‌پنجره", "پاسخ", "سکوت"] }], description: "یک تکنسین رادیو در ایستگاهی دورافتاده سیگنالی را رمزگشایی می‌کند که از فردا فرستاده شده است.", shortDescription: "پیامی از فردا، امروز رسید." },
  { title: "ماه کاغذی", originalTitle: "Paper Moon", type: "series", year: 2024, runtime: 42, rating: 8.2, genres: ["g-romance", "g-drama"], trending: 79, views: 1_680_000, age: "+12", cast: ["مهتاب رضایی", "حامد شریفی", "آوا رحیمی"], director: "مریم توکلی", creators: ["مریم توکلی"], company: "موج نو", seasons: [{ year: 2024, titles: ["نامه اول", "کافه نیمه‌شب", "باران", "تصمیم", "ماه کامل"] }, { year: 2025, titles: ["بازگشت", "فاصله", "یک روز دیگر", "کاغذ و آتش"] }], description: "دو نویسنده که هرگز همدیگر را ندیده‌اند، از طریق نامه‌هایی که در کتابخانه‌ای قدیمی جا گذاشته شده‌اند، عاشق هم می‌شوند.", shortDescription: "عاشقانه‌ای که با کاغذ شروع شد." },
  { title: "کارآگاه", originalTitle: "The Investigator", type: "series", year: 2025, runtime: 55, rating: 8.4, genres: ["g-crime", "g-mystery"], trending: 85, views: 2_320_000, age: "+15", cast: ["رضا شفق", "مینا پناهی", "بهرام کیانی"], director: "لیلا فرهمند", creators: ["لیلا فرهمند"], company: "نورفیلم", seasons: [{ year: 2025, titles: ["پرونده اول", "زخم کهنه", "دروغ", "شهود", "اعتراف"] }, { year: 2026, titles: ["پرونده دوم", "سایه", "شکار", "حقیقت"] }], description: "کارآگاهی که حافظه‌اش را از دست داده، پرونده‌های حل‌نشده‌اش را دوباره باز می‌کند و هر بار به خودش مشکوک‌تر می‌شود.", shortDescription: "هر پرونده، بخشی از خودش را پنهان کرده است." },
  { title: "فرکانس گمشده", originalTitle: "Lost Frequency", type: "series", year: 2023, runtime: 47, rating: 8.1, genres: ["g-thriller", "g-scifi"], trending: 75, views: 1_460_000, age: "+12", cast: ["کامران اکبری", "نیکا امینی", "بابک رستگار"], director: "آرش صفایی", creators: ["آرش صفایی"], company: "نورفیلم", seasons: [{ year: 2023, titles: ["قطع", "صدا", "تداخل", "خط چهارم", "پخش زنده"] }, { year: 2024, titles: ["موج", "کد", "مخاطب", "خاموشی"] }], description: "مجری یک برنامه رادیویی شبانه هر شب تماسی از یک شنونده می‌گیرد که آینده را پیش‌بینی می‌کند.", shortDescription: "شنونده‌ای که فردا را می‌داند." },
  { title: "ساعت طلایی", originalTitle: "Golden Hour", type: "series", year: 2024, runtime: 40, rating: 8.0, genres: ["g-drama", "g-family"], trending: 66, views: 1_020_000, age: "+7", cast: ["ترانه مهر", "کیانوش صبوری", "سارا نیک‌پور"], director: "نازنین بهرامی", creators: ["نازنین بهرامی"], company: "آفرینش", seasons: [{ year: 2024, titles: ["صبح", "عصرانه", "غروب", "شب", "طلوع"] }], description: "سه نسل از یک خانواده در یک کافه کوچک کنار هم زندگی می‌کنند؛ جایی که هر روز ساعت پنج، قصه‌ای تازه شروع می‌شود.", shortDescription: "قصه‌های یک کافه در ساعت پنج." },
  { title: "شاهد", originalTitle: "The Witness", type: "series", year: 2025, runtime: 49, rating: 8.3, genres: ["g-crime", "g-drama"], trending: 81, views: 1_820_000, age: "+15", cast: ["هستی مهدوی", "امیرحسین رستمی", "آیدا کریمی"], director: "مریم توکلی", creators: ["مریم توکلی", "آرش صفایی"], company: "موج نو", seasons: [{ year: 2025, titles: ["شب حادثه", "چهره", "پنجره", "دوربین", "سکوت"] }, { year: 2026, titles: ["دادگاه", "پرونده", "سایه", "حکم"] }], description: "تنها شاهد یک جنایت، دختری نوجوان است که نقاشی می‌کشد؛ نقاشی‌هایی که پلیس را به حقیقت نزدیک می‌کند.", shortDescription: "حقیقت را نقاشی کرده است." },
  { title: "شیفت شب", originalTitle: "Night Shift", type: "series", year: 2026, runtime: 38, rating: 7.9, genres: ["g-comedy", "g-drama"], trending: 73, views: 1_240_000, age: "+12", cast: ["سام درخشان", "مینا پناهی", "بهرام کیانی"], director: "آرش صفایی", creators: ["آرش صفایی"], company: "پرده استودیو", seasons: [{ year: 2026, titles: ["اولین شب", "مهمان ناخوانده", "کافه تعطیل", "دورهمی", "صبح شد"] }], description: "کارکنان یک بیمارستان کوچک در شیفت شب، میان اتفاقات عجیب و بیماران عجیب‌تر، بالاخره یاد می‌گیرند چطور با هم کنار بیایند.", shortDescription: "شب‌ها همه‌چیز فرق دارد." },
];

function makeEpisodes(seriesId: string, seasonIndex: number, titles: string[], year: number): Episode[] {
  return titles.map((title, index) => ({
    id: `${seriesId}-s${seasonIndex + 1}-e${index + 1}`,
    number: index + 1,
    title,
    description: `در قسمت ${index + 1} از فصل ${seasonIndex + 1}، ماجرا پیچیده‌تر می‌شود و شخصیت‌ها با انتخابی تازه روبه‌رو می‌شوند.`,
    duration: 38 + ((index * 7 + seasonIndex * 5) % 18),
    thumbnail: `/images/backdrops/backdrop-${String(((seasonIndex * 4 + index) % 10) + 1).padStart(2, "0")}.svg`,
    releaseDate: `${year}-${String(Math.min(12, index + 2)).padStart(2, "0")}-${String(5 + index * 3).padStart(2, "0")}`,
    sourceUrl: DEMO_VIDEO_URL,
  }));
}

function buildTitle(seed: TitleSeed, index: number): Title {
  const id = `t-${String(index + 1).padStart(2, "0")}`;
  const slug = seed.originalTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const createdAt = `${seed.year}-${String((index % 9) + 1).padStart(2, "0")}-${String((index % 20) + 6).padStart(2, "0")}T10:00:00.000Z`;
  const seasons: Season[] | undefined = seed.seasons?.map((season, seasonIndex) => ({
    id: `${id}-s${seasonIndex + 1}`,
    number: seasonIndex + 1,
    title: `فصل ${seasonIndex + 1}`,
    year: season.year,
    episodes: makeEpisodes(id, seasonIndex, season.titles, season.year),
  }));
  const episodes = seasons?.flatMap((season) => season.episodes) ?? [];
  const totalRuntime = seed.type === "series" ? episodes.reduce((sum, episode) => sum + episode.duration, 0) : seed.runtime;
  const views = seed.views ?? 1_000_000;
  return {
    id,
    slug,
    title: seed.title,
    originalTitle: seed.originalTitle,
    type: seed.type,
    description: seed.description,
    shortDescription: seed.shortDescription,
    poster: `/images/posters/poster-${String(index + 1).padStart(2, "0")}.svg`,
    backdrop: `/images/backdrops/backdrop-${String((index % 10) + 1).padStart(2, "0")}.svg`,
    trailerUrl: DEMO_VIDEO_URL,
    releaseDate: `${seed.year}-${String((index % 9) + 1).padStart(2, "0")}-${String((index % 20) + 5).padStart(2, "0")}`,
    releaseYear: seed.year,
    runtime: seed.runtime,
    ageRating: seed.age ?? "+12",
    rating: seed.rating,
    genres: seed.genres,
    categories: [index % 3 === 0 ? "cat-originals" : index % 3 === 1 ? "cat-trending" : "cat-weekend", seed.type === "series" ? "cat-weekend" : "cat-award"],
    cast: seed.cast ?? ["امیرحسین رستمی", "هستی مهدوی", "کامران اکبری"],
    director: seed.director ?? "آرش صفایی",
    creators: seed.creators ?? [seed.director ?? "آرش صفایی"],
    productionCompany: seed.company ?? "پرده استودیو",
    country: seed.country ?? "ایران",
    languages: ["فارسی", "انگلیسی"],
    subtitles: ["فارسی", "انگلیسی", "عربی"],
    quality: seed.quality ?? "4K HDR",
    status: seed.status ?? "published",
    featured: seed.featured ?? false,
    exclusive: seed.exclusive ?? false,
    trendingScore: seed.trending ?? 70,
    popularity: Math.round(seed.rating * 10 + (seed.trending ?? 70) / 3),
    views,
    watchHours: Math.round((views * totalRuntime) / 3600),
    createdAt,
    seoTitle: `${seed.title} | تماشای آنلاین در پرده`,
    seoDescription: seed.shortDescription,
    seasons,
  };
}

export const titles: Title[] = [...movieSeeds, ...seriesSeeds].map(buildTitle);

export const collections: Collection[] = [
  { id: "col-1", title: "داغ‌ترین‌های این هفته", slug: "trending-now", description: "آثاری که این هفته همه درباره‌شان حرف می‌زنند.", image: "/images/backdrops/backdrop-01.svg", titleIds: ["t-01", "t-03", "t-21", "t-24", "t-05", "t-22", "t-19"], order: 1, visible: true, featured: true, startsAt: "2026-12-20", endsAt: "2027-01-05" },
  { id: "col-2", title: "انتخاب سردبیر", slug: "editors-choice", description: "قصه‌هایی که به نظر ما شایسته یک شب بی‌فراموش‌شدنی‌اند.", image: "/images/backdrops/backdrop-02.svg", titleIds: ["t-11", "t-20", "t-02", "t-21", "t-10", "t-16"], order: 2, visible: true, featured: true, startsAt: "2026-12-01", endsAt: "2027-02-01" },
  { id: "col-3", title: "بهترین فیلم‌ها", slug: "best-movies", description: "منتخبی از تحسین‌شده‌ترین فیلم‌های پرده.", image: "/images/backdrops/backdrop-03.svg", titleIds: ["t-03", "t-05", "t-01", "t-11", "t-19", "t-17"], order: 3, visible: true, featured: false, startsAt: "2026-11-01", endsAt: "2027-03-01" },
  { id: "col-4", title: "سریال‌های اعتیادآور", slug: "binge-worthy-series", description: "از قسمت اول تا آخر، بلند نشوید.", image: "/images/backdrops/backdrop-04.svg", titleIds: ["t-24", "t-21", "t-22", "t-23", "t-26", "t-29"], order: 4, visible: true, featured: true, startsAt: "2026-12-15", endsAt: "2027-01-30" },
  { id: "col-5", title: "پیشنهاد آخر هفته", slug: "weekend-picks", description: "ترکیبی از هیجان، خنده و قصه‌های گرم برای دو روز تعطیل.", image: "/images/backdrops/backdrop-05.svg", titleIds: ["t-14", "t-13", "t-18", "t-28", "t-30", "t-12"], order: 5, visible: true, featured: false, startsAt: "2026-12-24", endsAt: "2027-01-10" },
];
