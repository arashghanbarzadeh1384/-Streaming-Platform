import { describe, expect, it } from "vitest";
import { toSessionSnapshot, toStoreProfile } from "@/services/api/session-mapper";

describe("session mapper", () => {
  it("keeps the real profile id and coerces unknown quality to auto", () => {
    const profile = toStoreProfile({
      id: "p-1-1",
      name: "آرمین",
      avatar: "",
      kids: false,
      language: "fa",
      autoplay: true,
      quality: "4K HDR",
      subtitles: true,
    });

    expect(profile.id).toBe("p-1-1");
    expect(profile.quality).toBe("auto");
    expect(profile.avatar).toBe("/images/avatars/avatar-1.svg");
  });

  it("marks admin roles and maps profiles", () => {
    const snapshot = toSessionSnapshot({
      id: "u-1",
      name: "مدیر پرده",
      email: "admin@pardeh.example",
      avatar: "/images/avatars/avatar-8.svg",
      roles: ["SUPER_ADMIN"],
      profiles: [
        { id: "p-9-1", name: "میز", avatar: "/images/avatars/avatar-8.svg", kids: false, language: "fa", autoplay: true, quality: "1080p", subtitles: true },
      ],
    });

    expect(snapshot.role).toBe("admin");
    expect(snapshot.isAuthenticated).toBe(true);
    expect(snapshot.profiles[0].id).toBe("p-9-1");
  });

  it("treats regular users as members", () => {
    const snapshot = toSessionSnapshot({
      id: "u-2",
      name: "کاربر",
      email: "user1@pardeh.example",
      avatar: "",
      roles: ["USER"],
      profiles: [],
    });

    expect(snapshot.role).toBe("member");
    expect(snapshot.profiles).toEqual([]);
  });
});
