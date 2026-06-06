import { z } from "zod"

export const PASSWORD_POLICY_DESCRIPTION =
  "Use at least 8 characters with uppercase, lowercase, number, and special character."

const passwordPolicy = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .regex(/[A-Z]/, "Password must include an uppercase letter.")
  .regex(/[a-z]/, "Password must include a lowercase letter.")
  .regex(/[0-9]/, "Password must include a number.")
  .regex(/[^A-Za-z0-9]/, "Password must include a special character.")

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  rememberMe: z.boolean(),
})

export const registerSchema = z
  .object({
    email: z.email("Enter a valid email address."),
    fullName: z.string().trim().min(2, "Full name is required."),
    password: passwordPolicy,
    confirmPassword: z.string().min(1, "Confirm your password."),
    acceptedTerms: z.boolean().refine((value) => value, "You must accept the terms."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })

export const forgotPasswordSchema = z.object({
  email: z.email("Enter a valid email address."),
})

export const resetPasswordSchema = z
  .object({
    password: passwordPolicy,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    password: passwordPolicy,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })

export type LoginFormValues = z.input<typeof loginSchema>
export type RegisterFormValues = z.input<typeof registerSchema>
export type ForgotPasswordFormValues = z.input<typeof forgotPasswordSchema>
export type ResetPasswordFormValues = z.input<typeof resetPasswordSchema>
export type ChangePasswordFormValues = z.input<typeof changePasswordSchema>

export function getPasswordStrength(password: string) {
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ]
  const score = checks.filter(Boolean).length

  return {
    score,
    percent: (score / checks.length) * 100,
    label: score <= 2 ? "Weak" : score <= 4 ? "Good" : "Strong",
    valid: score === checks.length,
  }
}
