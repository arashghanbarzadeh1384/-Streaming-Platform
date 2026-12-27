"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { categories as seedCategories, collections as seedCollections, genres as seedGenres, titles as seedTitles } from "@/data/mock/catalog";
import {
  defaultSettings,
  notifications as seedNotifications,
  people as seedPeople,
  plans as seedPlans,
  reviews as seedReviews,
  subscriptions as seedSubscriptions,
  users as seedUsers,
} from "@/data/mock/admin";
import type {
  AdminSettings,
  Category,
  Collection,
  Episode,
  Genre,
  NotificationItem,
  Person,
  Plan,
  Review,
  ReviewStatus,
  Season,
  Subscription,
  Title,
  User,
  UserProfile,
  WatchProgress,
} from "@/types";
import type { CatalogSnapshot } from "@/services/api/catalog-service";
import { createId } from "@/lib/utils";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

interface AuthState {
  isAuthenticated: boolean;
  name: string;
  email: string;
  role: "member" | "admin";
}

interface AppState {
  titles: Title[];
  genres: Genre[];
  categories: Category[];
  collections: Collection[];
  people: Person[];
  users: User[];
  reviews: Review[];
  plans: Plan[];
  subscriptions: Subscription[];
  notifications: NotificationItem[];
  settings: AdminSettings;
  watchlist: string[];
  progress: WatchProgress[];
  likes: Record<string, "like" | "dislike">;
  auth: AuthState;
  profiles: UserProfile[];
  currentProfileId: string;
  searchHistory: string[];
  selectedPlanId: string | null;
  /** Where the current catalog data came from. */
  catalogSource: "mock" | "api";
  catalogSyncedAt: string | null;
  /** True once an admin action has locally modified the catalog. */
  catalogDirty: boolean;
  hydrateCatalog: (snapshot: CatalogSnapshot) => void;
  setCatalogSource: (source: "mock" | "api") => void;
  markCatalogSynced: () => void;
  toggleWatchlist: (titleId: string) => void;
  updateProgress: (progress: Omit<WatchProgress, "updatedAt">) => void;
  removeProgress: (titleId: string) => void;
  clearProgress: () => void;
  setLike: (titleId: string, value: "like" | "dislike") => void;
  login: (email: string, name?: string) => void;
  logout: () => void;
  /** Applies a real (or unauthenticated) backend session, replacing mock auth/profiles when present. */
  setSession: (session: {
    isAuthenticated: boolean;
    name: string;
    email: string;
    role: "member" | "admin";
    profiles?: UserProfile[];
  }) => void;
  setProfile: (profileId: string) => void;
  addProfile: (profile: Omit<UserProfile, "id">) => void;
  updateProfile: (profile: UserProfile) => void;
  deleteProfile: (profileId: string) => void;
  addSearch: (query: string) => void;
  clearSearchHistory: () => void;
  selectPlan: (planId: string) => void;
  upsertTitle: (title: Title) => void;
  deleteTitles: (ids: string[]) => void;
  duplicateTitle: (id: string) => void;
  setTitleStatus: (ids: string[], status: Title["status"]) => void;
  toggleTitleFeatured: (id: string) => void;
  addSeason: (titleId: string, season: Omit<Season, "id" | "episodes">) => void;
  updateSeason: (titleId: string, season: Season) => void;
  deleteSeason: (titleId: string, seasonId: string) => void;
  upsertEpisode: (titleId: string, seasonId: string, episode: Episode) => void;
  deleteEpisode: (titleId: string, seasonId: string, episodeId: string) => void;
  reorderEpisode: (titleId: string, seasonId: string, episodeId: string, direction: -1 | 1) => void;
  upsertGenre: (genre: Genre) => void;
  deleteGenre: (id: string) => void;
  upsertCategory: (category: Category) => void;
  deleteCategory: (id: string) => void;
  upsertCollection: (collection: Collection) => void;
  deleteCollection: (id: string) => void;
  upsertPerson: (person: Person) => void;
  deletePerson: (id: string) => void;
  upsertUser: (user: User) => void;
  deleteUser: (id: string) => void;
  toggleUserStatus: (id: string) => void;
  setReviewStatus: (id: string, status: ReviewStatus) => void;
  addReview: (review: Omit<Review, "id" | "createdAt" | "status">) => void;
  deleteReview: (id: string) => void;
  addNotification: (notification: NotificationItem) => void;
  updateNotification: (notification: NotificationItem) => void;
  deleteNotification: (id: string) => void;
  updateSubscription: (subscription: Subscription) => void;
  deleteSubscription: (id: string) => void;
  updateSettings: (settings: AdminSettings) => void;
  updateAdminProfile: (name: string, email: string) => void;
  resetDemoData: () => void;
}

const initialProfiles: UserProfile[] = [
  { id: "profile-1", name: "آرمین", avatar: "/images/avatars/avatar-1.svg", kids: false, language: "fa", autoplay: true, quality: "auto", subtitles: true },
  { id: "profile-2", name: "سارا", avatar: "/images/avatars/avatar-2.svg", kids: false, language: "fa", autoplay: true, quality: "1080p", subtitles: true },
  { id: "profile-3", name: "کودکان", avatar: "/images/avatars/avatar-3.svg", kids: true, language: "fa", autoplay: false, quality: "720p", subtitles: true },
];

const initialProgress: WatchProgress[] = [
  { titleId: "t-24", episodeId: "t-24-s1-e2", progressSeconds: 940, durationSeconds: 3000, updatedAt: "2026-12-26T20:10:00.000Z" },
  { titleId: "t-01", progressSeconds: 2840, durationSeconds: 7440, updatedAt: "2026-12-26T18:40:00.000Z" },
  { titleId: "t-21", episodeId: "t-21-s1-e3", progressSeconds: 1120, durationSeconds: 3120, updatedAt: "2026-12-25T22:15:00.000Z" },
  { titleId: "t-19", progressSeconds: 1500, durationSeconds: 7380, updatedAt: "2026-12-25T16:05:00.000Z" },
  { titleId: "t-22", episodeId: "t-22-s1-e1", progressSeconds: 1850, durationSeconds: 2880, updatedAt: "2026-12-24T23:30:00.000Z" },
  { titleId: "t-05", progressSeconds: 4100, durationSeconds: 8460, updatedAt: "2026-12-24T19:00:00.000Z" },
];

const seedState = () => ({
  titles: clone(seedTitles),
  genres: clone(seedGenres),
  categories: clone(seedCategories),
  collections: clone(seedCollections),
  people: clone(seedPeople),
  users: clone(seedUsers),
  reviews: clone(seedReviews),
  plans: clone(seedPlans),
  subscriptions: clone(seedSubscriptions),
  notifications: clone(seedNotifications),
  settings: clone(defaultSettings),
  watchlist: ["t-03", "t-21", "t-13", "t-24", "t-11", "t-16"],
  progress: clone(initialProgress),
  likes: { "t-01": "like", "t-03": "like" } as Record<string, "like" | "dislike">,
  auth: { isAuthenticated: true, name: "آرمین رضایی", email: "armin@pardeh.example", role: "member" } as AuthState,
  profiles: clone(initialProfiles),
  currentProfileId: "profile-1",
  searchHistory: ["تهران نیمه‌شب", "علمی تخیلی", "سریال جنایی"],
  selectedPlanId: null as string | null,
  catalogSource: "mock" as "mock" | "api",
  catalogSyncedAt: null as string | null,
  catalogDirty: false,
});

const CATALOG_KEYS = ["titles", "genres", "categories", "collections"] as const;

function withCatalogDirty(partial: Record<string, unknown>) {
  if (!partial || typeof partial !== "object") return partial;
  if ("catalogDirty" in partial) return partial;
  if (CATALOG_KEYS.some((key) => key in partial)) return { ...partial, catalogDirty: true };
  return partial;
}

function updateTitle(titles: Title[], titleId: string, updater: (title: Title) => Title) {
  return titles.map((title) => (title.id === titleId ? updater(title) : title));
}

export const useAppStore = create<AppState>()(
  persist(
    (rawSet) => {
      type SetState = (
        partial: Partial<AppState> | ((state: AppState) => Partial<AppState>),
        replace?: boolean,
      ) => void;
      const set: SetState = (partial, replace) =>
        (rawSet as unknown as SetState)(
          (state) => withCatalogDirty(typeof partial === "function" ? partial(state) : partial) as Partial<AppState>,
          replace,
        );

      return {
        ...seedState(),
      hydrateCatalog: (snapshot) =>
        set({
          titles: snapshot.titles,
          genres: snapshot.genres,
          categories: snapshot.categories,
          collections: snapshot.collections,
          catalogSource: "api",
          catalogSyncedAt: new Date().toISOString(),
          catalogDirty: false,
        }),
      setCatalogSource: (source) => set({ catalogSource: source }),
      markCatalogSynced: () => set({ catalogSyncedAt: new Date().toISOString() }),
      toggleWatchlist: (titleId) =>
        set((state) => ({
          watchlist: state.watchlist.includes(titleId)
            ? state.watchlist.filter((id) => id !== titleId)
            : [titleId, ...state.watchlist],
        })),
      updateProgress: (progress) =>
        set((state) => ({
          progress: [
            { ...progress, updatedAt: new Date().toISOString() },
            ...state.progress.filter((item) => item.titleId !== progress.titleId),
          ],
        })),
      removeProgress: (titleId) => set((state) => ({ progress: state.progress.filter((item) => item.titleId !== titleId) })),
      clearProgress: () => set({ progress: [] }),
      setLike: (titleId, value) =>
        set((state) => {
          const likes = { ...state.likes };
          if (likes[titleId] === value) delete likes[titleId];
          else likes[titleId] = value;
          return { likes };
        }),
      login: (email, name) =>
        set({
          auth: {
            isAuthenticated: true,
            email,
            name: name || email.split("@")[0] || "کاربر پرده",
            role: email.includes("admin") ? "admin" : "member",
          },
        }),
      logout: () => set({ auth: { isAuthenticated: false, name: "", email: "", role: "member" } }),
      setSession: (session) =>
        set((state) => {
          const profiles = session.profiles && session.profiles.length > 0 ? session.profiles : state.profiles;
          const stillValid = profiles.some((profile) => profile.id === state.currentProfileId);
          return {
            auth: {
              isAuthenticated: session.isAuthenticated,
              name: session.name,
              email: session.email,
              role: session.role,
            },
            profiles,
            currentProfileId: stillValid ? state.currentProfileId : (profiles[0]?.id ?? state.currentProfileId),
          };
        }),
      setProfile: (profileId) => set({ currentProfileId: profileId }),
      addProfile: (profile) =>
        set((state) => ({ profiles: [...state.profiles, { ...profile, id: createId("profile") }] })),
      updateProfile: (profile) =>
        set((state) => ({ profiles: state.profiles.map((item) => (item.id === profile.id ? profile : item)) })),
      deleteProfile: (profileId) =>
        set((state) => {
          if (state.profiles.length <= 1) return state;
          const profiles = state.profiles.filter((item) => item.id !== profileId);
          return { profiles, currentProfileId: state.currentProfileId === profileId ? profiles[0].id : state.currentProfileId };
        }),
      addSearch: (query) =>
        set((state) => ({
          searchHistory: [query, ...state.searchHistory.filter((item) => item !== query)].slice(0, 8),
        })),
      clearSearchHistory: () => set({ searchHistory: [] }),
      selectPlan: (planId) => set({ selectedPlanId: planId }),
      upsertTitle: (title) =>
        set((state) => ({
          titles: state.titles.some((item) => item.id === title.id)
            ? state.titles.map((item) => (item.id === title.id ? title : item))
            : [title, ...state.titles],
        })),
      deleteTitles: (ids) => set((state) => ({ titles: state.titles.filter((item) => !ids.includes(item.id)) })),
      duplicateTitle: (id) =>
        set((state) => {
          const source = state.titles.find((item) => item.id === id);
          if (!source) return state;
          const copy: Title = {
            ...clone(source),
            id: createId("t"),
            slug: `${source.slug}-copy`,
            title: `${source.title} (کپی)`,
            status: "draft",
            featured: false,
            createdAt: new Date().toISOString(),
          };
          return { titles: [copy, ...state.titles] };
        }),
      setTitleStatus: (ids, status) =>
        set((state) => ({ titles: state.titles.map((item) => (ids.includes(item.id) ? { ...item, status } : item)) })),
      toggleTitleFeatured: (id) =>
        set((state) => ({ titles: updateTitle(state.titles, id, (item) => ({ ...item, featured: !item.featured })) })),
      addSeason: (titleId, season) =>
        set((state) => ({
          titles: updateTitle(state.titles, titleId, (title) => ({
            ...title,
            seasons: [...(title.seasons ?? []), { ...season, id: createId("season"), episodes: [] }],
          })),
        })),
      updateSeason: (titleId, season) =>
        set((state) => ({
          titles: updateTitle(state.titles, titleId, (title) => ({
            ...title,
            seasons: (title.seasons ?? []).map((item) => (item.id === season.id ? season : item)),
          })),
        })),
      deleteSeason: (titleId, seasonId) =>
        set((state) => ({
          titles: updateTitle(state.titles, titleId, (title) => ({
            ...title,
            seasons: (title.seasons ?? []).filter((item) => item.id !== seasonId),
          })),
        })),
      upsertEpisode: (titleId, seasonId, episode) =>
        set((state) => ({
          titles: updateTitle(state.titles, titleId, (title) => ({
            ...title,
            seasons: (title.seasons ?? []).map((season) =>
              season.id === seasonId
                ? {
                    ...season,
                    episodes: season.episodes.some((item) => item.id === episode.id)
                      ? season.episodes.map((item) => (item.id === episode.id ? episode : item))
                      : [...season.episodes, episode],
                  }
                : season,
            ),
          })),
        })),
      deleteEpisode: (titleId, seasonId, episodeId) =>
        set((state) => ({
          titles: updateTitle(state.titles, titleId, (title) => ({
            ...title,
            seasons: (title.seasons ?? []).map((season) =>
              season.id === seasonId
                ? { ...season, episodes: season.episodes.filter((item) => item.id !== episodeId) }
                : season,
            ),
          })),
        })),
      reorderEpisode: (titleId, seasonId, episodeId, direction) =>
        set((state) => ({
          titles: updateTitle(state.titles, titleId, (title) => ({
            ...title,
            seasons: (title.seasons ?? []).map((season) => {
              if (season.id !== seasonId) return season;
              const episodes = [...season.episodes];
              const index = episodes.findIndex((item) => item.id === episodeId);
              const target = index + direction;
              if (index < 0 || target < 0 || target >= episodes.length) return season;
              [episodes[index], episodes[target]] = [episodes[target], episodes[index]];
              return { ...season, episodes: episodes.map((episode, i) => ({ ...episode, number: i + 1 })) };
            }),
          })),
        })),
      upsertGenre: (genre) =>
        set((state) => ({
          genres: state.genres.some((item) => item.id === genre.id)
            ? state.genres.map((item) => (item.id === genre.id ? genre : item))
            : [...state.genres, genre],
        })),
      deleteGenre: (id) => set((state) => ({ genres: state.genres.filter((item) => item.id !== id) })),
      upsertCategory: (category) =>
        set((state) => ({
          categories: state.categories.some((item) => item.id === category.id)
            ? state.categories.map((item) => (item.id === category.id ? category : item))
            : [...state.categories, category],
        })),
      deleteCategory: (id) => set((state) => ({ categories: state.categories.filter((item) => item.id !== id) })),
      upsertCollection: (collection) =>
        set((state) => ({
          collections: state.collections.some((item) => item.id === collection.id)
            ? state.collections.map((item) => (item.id === collection.id ? collection : item))
            : [...state.collections, collection],
        })),
      deleteCollection: (id) => set((state) => ({ collections: state.collections.filter((item) => item.id !== id) })),
      upsertPerson: (person) =>
        set((state) => ({
          people: state.people.some((item) => item.id === person.id)
            ? state.people.map((item) => (item.id === person.id ? person : item))
            : [...state.people, person],
        })),
      deletePerson: (id) => set((state) => ({ people: state.people.filter((item) => item.id !== id) })),
      upsertUser: (user) =>
        set((state) => ({
          users: state.users.some((item) => item.id === user.id)
            ? state.users.map((item) => (item.id === user.id ? user : item))
            : [user, ...state.users],
        })),
      deleteUser: (id) => set((state) => ({ users: state.users.filter((item) => item.id !== id) })),
      toggleUserStatus: (id) =>
        set((state) => ({
          users: state.users.map((item) => (item.id === id ? { ...item, status: item.status === "active" ? "suspended" : "active" } : item)),
        })),
      setReviewStatus: (id, status) =>
        set((state) => ({ reviews: state.reviews.map((item) => (item.id === id ? { ...item, status } : item)) })),
      addReview: (review) =>
        set((state) => ({
          reviews: [{ ...review, id: createId("rev"), status: "pending", createdAt: new Date().toISOString() }, ...state.reviews],
        })),
      deleteReview: (id) => set((state) => ({ reviews: state.reviews.filter((item) => item.id !== id) })),
      addNotification: (notification) => set((state) => ({ notifications: [notification, ...state.notifications] })),
      updateNotification: (notification) =>
        set((state) => ({
          notifications: state.notifications.map((item) => (item.id === notification.id ? notification : item)),
        })),
      deleteNotification: (id) => set((state) => ({ notifications: state.notifications.filter((item) => item.id !== id) })),
      updateSubscription: (subscription) =>
        set((state) => ({
          subscriptions: state.subscriptions.map((item) => (item.id === subscription.id ? subscription : item)),
        })),
      deleteSubscription: (id) =>
        set((state) => ({ subscriptions: state.subscriptions.filter((item) => item.id !== id) })),
      updateSettings: (settings) => set({ settings }),
      updateAdminProfile: (name, email) =>
        set((state) => ({
          auth: { ...state.auth, name, email, role: "admin", isAuthenticated: true },
        })),
      resetDemoData: () => {
        const fresh = seedState();
        set({ ...fresh, catalogDirty: false });
        try {
          window.localStorage.removeItem("pardeh-app-store");
        } catch {
          // Storage may be disabled; the in-memory reset still succeeds.
        }
      },
      };
    },
    {
      name: "pardeh-app-store",
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        titles: state.titles,
        genres: state.genres,
        categories: state.categories,
        collections: state.collections,
        people: state.people,
        users: state.users,
        reviews: state.reviews,
        plans: state.plans,
        subscriptions: state.subscriptions,
        notifications: state.notifications,
        settings: state.settings,
        watchlist: state.watchlist,
        progress: state.progress,
        likes: state.likes,
        auth: state.auth,
        profiles: state.profiles,
        currentProfileId: state.currentProfileId,
        searchHistory: state.searchHistory,
        selectedPlanId: state.selectedPlanId,
        catalogSource: state.catalogSource,
        catalogSyncedAt: state.catalogSyncedAt,
        catalogDirty: state.catalogDirty,
      }),
    },
  ),
);
