export type ContentType = "movie" | "series";
export type ContentStatus = "published" | "draft" | "scheduled";
export type ReviewStatus = "pending" | "approved" | "rejected" | "hidden";
export type UserStatus = "active" | "suspended";
export type UserRole = "member" | "admin";
export type SubscriptionStatus = "active" | "expired" | "cancelled" | "trial";

export interface Episode {
  id: string;
  number: number;
  title: string;
  description: string;
  duration: number;
  thumbnail: string;
  releaseDate: string;
  sourceUrl: string;
}

export interface Season {
  id: string;
  number: number;
  title: string;
  year: number;
  episodes: Episode[];
}

export interface Title {
  id: string;
  slug: string;
  title: string;
  originalTitle: string;
  type: ContentType;
  description: string;
  shortDescription: string;
  poster: string;
  backdrop: string;
  trailerUrl: string;
  releaseDate: string;
  releaseYear: number;
  runtime: number;
  ageRating: string;
  rating: number;
  genres: string[];
  categories: string[];
  cast: string[];
  director: string;
  creators: string[];
  productionCompany: string;
  country: string;
  languages: string[];
  subtitles: string[];
  quality: string;
  status: ContentStatus;
  featured: boolean;
  exclusive: boolean;
  trendingScore: number;
  popularity: number;
  views: number;
  watchHours: number;
  createdAt: string;
  seoTitle: string;
  seoDescription: string;
  seasons?: Season[];
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
  description: string;
  artwork: string;
  color: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  order: number;
  active: boolean;
  featured: boolean;
}

export interface Collection {
  id: string;
  title: string;
  slug: string;
  description: string;
  image: string;
  titleIds: string[];
  order: number;
  visible: boolean;
  featured: boolean;
  startsAt: string;
  endsAt: string;
}

export interface Person {
  id: string;
  name: string;
  role: "actor" | "director" | "writer" | "producer";
  biography: string;
  image: string;
  birthYear: number;
  contentIds: string[];
}

export interface UserProfile {
  id: string;
  name: string;
  avatar: string;
  kids: boolean;
  language: "fa" | "en";
  autoplay: boolean;
  quality: "auto" | "1080p" | "720p";
  subtitles: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  status: UserStatus;
  role: UserRole;
  joinedAt: string;
  planId: string;
  profiles: UserProfile[];
  watchMinutes: number;
  lastActive: string;
}

export interface Review {
  id: string;
  titleId: string;
  userId: string;
  rating: number;
  text: string;
  status: ReviewStatus;
  createdAt: string;
}

export interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  period: "monthly" | "yearly";
  quality: string;
  screens: number;
  downloads: boolean;
  features: string[];
  popular: boolean;
  accent: string;
}

export interface Subscription {
  id: string;
  userId: string;
  planId: string;
  status: SubscriptionStatus;
  startedAt: string;
  expiresAt: string;
  autoRenew: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  audience: "all" | "subscribers" | "new-users" | "kids";
  status: "draft" | "scheduled" | "sent";
  scheduledAt: string;
  createdAt: string;
}

export interface WatchProgress {
  titleId: string;
  episodeId?: string;
  progressSeconds: number;
  durationSeconds: number;
  updatedAt: string;
}

export interface AdminSettings {
  brandName: string;
  tagline: string;
  supportEmail: string;
  defaultLanguage: "fa" | "en";
  defaultTheme: "dark" | "light" | "system";
  adminName: string;
  adminEmail: string;
  defaultQuality: string;
  autoplay: boolean;
  subtitles: boolean;
  seoTitle: string;
  seoDescription: string;
  homepageSections: { id: string; label: string; visible: boolean }[];
  notifications: { email: boolean; push: boolean; product: boolean };
}

export interface CatalogFilters {
  query?: string;
  type?: ContentType | "all";
  genre?: string;
  year?: string;
  minRating?: number;
  sort?: "popular" | "rating" | "newest" | "title";
}

export interface DashboardStats {
  totalMovies: number;
  totalSeries: number;
  totalEpisodes: number;
  totalUsers: number;
  activeSubscriptions: number;
  totalWatchHours: number;
}
