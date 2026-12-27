import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().min(1, "ایمیل را وارد کنید.").email("ایمیل معتبر وارد کنید."),
  password: z.string().min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد."),
  remember: z.boolean(),
});

export const registerSchema = z
  .object({
    name: z.string().min(3, "نام باید حداقل ۳ کاراکتر باشد."),
    email: z.string().min(1, "ایمیل را وارد کنید.").email("ایمیل معتبر وارد کنید."),
    password: z
      .string()
      .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد.")
      .regex(/[A-Za-z]/, "رمز باید حداقل یک حرف داشته باشد.")
      .regex(/[0-9]/, "رمز باید حداقل یک عدد داشته باشد."),
    confirmPassword: z.string().min(1, "تکرار رمز را وارد کنید."),
    terms: z.boolean().refine((value) => value, "پذیرش قوانین الزامی است."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "رمزها یکسان نیستند.",
  });

export const forgotPasswordSchema = z.object({
  email: z.string().min(1, "ایمیل را وارد کنید.").email("ایمیل معتبر وارد کنید."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد.")
      .regex(/[A-Za-z]/, "رمز باید حداقل یک حرف داشته باشد.")
      .regex(/[0-9]/, "رمز باید حداقل یک عدد داشته باشد."),
    confirmPassword: z.string().min(1, "تکرار رمز را وارد کنید."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "رمزها یکسان نیستند.",
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
