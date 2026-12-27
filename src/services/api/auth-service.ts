import { api } from "@/lib/api/client";
import type { AuthService, AuthUser } from "@/services/interfaces/playback-service";

/**
 * Real authentication against the NestJS backend via the BFF proxy.
 *
 * The backend issues HttpOnly cookies, so the client never stores tokens.
 * The same-origin BFF preserves the `Set-Cookie` chain.
 */
export const apiAuthService: AuthService = {
  /** `POST /auth/login` */
  login(input) {
    return api.post<AuthUser>(
      "/auth/login",
      { email: input.email, password: input.password, rememberMe: input.rememberMe ?? false },
      { skipCsrfHeader: true },
    );
  },

  /** `GET /auth/me` */
  me() {
    return api.get<AuthUser>("/auth/me");
  },

  /** `POST /auth/logout` */
  logout() {
    return api.post<{ loggedOut: boolean }>("/auth/logout");
  },
};
