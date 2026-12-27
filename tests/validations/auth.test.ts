import { describe, expect, it } from "vitest";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validations/auth";

describe("auth validation schemas", () => {
  it("accepts a valid login and rejects invalid credentials", () => {
    expect(loginSchema.safeParse({ email: "armin@pardeh.example", password: "Pardeh@1234", remember: true }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "not-an-email", password: "short", remember: false }).success).toBe(false);
  });

  it("requires a strong password, matching confirmation, and accepted terms on registration", () => {
    const valid = {
      name: "آرمین رضایی",
      email: "armin@pardeh.example",
      password: "Pardeh@1234",
      confirmPassword: "Pardeh@1234",
      terms: true,
    };

    expect(registerSchema.safeParse(valid).success).toBe(true);
    expect(registerSchema.safeParse({ ...valid, password: "password", confirmPassword: "password" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, confirmPassword: "Different@1234" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, terms: false }).success).toBe(false);
  });

  it("validates forgot-password and reset-password payloads", () => {
    expect(forgotPasswordSchema.safeParse({ email: "armin@pardeh.example" }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "invalid" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: "NewPass@123", confirmPassword: "NewPass@123" }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: "NewPass@123", confirmPassword: "Mismatch@123" }).success).toBe(false);
  });
});
