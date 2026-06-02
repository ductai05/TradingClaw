import { describe, expect, it } from "vitest"

import {
  forgotPasswordSchema,
  getPasswordStrength,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "./schemas"

const validPassword = "Trading1!"

describe("auth schemas", () => {
  it("validates login and forgot-password email inputs", () => {
    expect(
      loginSchema.safeParse({
        email: "user@example.com",
        password: "password",
        rememberMe: false,
      }).success,
    ).toBe(true)
    expect(forgotPasswordSchema.safeParse({ email: "not-an-email" }).success).toBe(false)
  })

  it("accepts passwords that satisfy the explicit policy", () => {
    const result = registerSchema.safeParse({
      email: "user@example.com",
      fullName: "Test User",
      password: validPassword,
      confirmPassword: validPassword,
      acceptedTerms: true,
    })

    expect(result.success).toBe(true)
  })

  it("rejects passwords missing any required policy fixture", () => {
    const fixtures = [
      "short1!",
      "missingnumber!",
      "MISSINGLOWER1!",
      "missingupper1!",
      "MissingNumber!",
      "MissingSpecial1",
    ]

    for (const password of fixtures) {
      const result = resetPasswordSchema.safeParse({
        password,
        confirmPassword: password,
      })

      expect(result.success).toBe(false)
    }
  })

  it("reports password strength against the same policy", () => {
    expect(getPasswordStrength(validPassword)).toMatchObject({
      score: 5,
      percent: 100,
      label: "Strong",
      valid: true,
    })
  })
})
