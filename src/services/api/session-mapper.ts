import type { AuthUser, BackendProfile } from "@/services/interfaces/playback-service";
import type { UserProfile } from "@/types";

const ADMIN_ROLES = new Set(["ADMIN", "SUPER_ADMIN"]);
const PROFILE_QUALITIES = new Set(["auto", "1080p", "720p"]);

/** Normalizes a backend profile into the storefront `UserProfile` shape (keeping the real id). */
export function toStoreProfile(profile: BackendProfile): UserProfile {
  const quality = PROFILE_QUALITIES.has(profile.quality) ? (profile.quality as UserProfile["quality"]) : "auto";
  return {
    id: profile.id,
    name: profile.name,
    avatar: profile.avatar || "/images/avatars/avatar-1.svg",
    kids: profile.kids,
    language: profile.language === "en" ? "en" : "fa",
    autoplay: profile.autoplay,
    quality,
    subtitles: profile.subtitles,
  };
}

export interface SessionSnapshot {
  isAuthenticated: boolean;
  name: string;
  email: string;
  role: "member" | "admin";
  profiles: UserProfile[];
}

/** Maps a backend auth payload to the slice stored in the app store. */
export function toSessionSnapshot(user: AuthUser): SessionSnapshot {
  return {
    isAuthenticated: true,
    name: user.name,
    email: user.email,
    role: user.roles.some((role) => ADMIN_ROLES.has(role)) ? "admin" : "member",
    profiles: user.profiles.map(toStoreProfile),
  };
}
