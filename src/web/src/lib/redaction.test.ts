import { describe, expect, it } from "vitest"

import { maskCredentialValue, redactSecretFields, redactSensitiveText } from "./redaction"

describe("redaction helpers", () => {
  it("redacts bearer tokens and JWT-like values from text", () => {
    expect(redactSensitiveText("failed Bearer eyJabc.def.ghi")).toBe("failed [redacted]")
    expect(redactSensitiveText("jwt eyJabc.def.ghi leaked")).toBe("jwt [redacted] leaked")
  })

  it("masks credential values with stable visible edges", () => {
    expect(maskCredentialValue("binance-key-7K2A")).toBe("bin_****_7K2A")
  })

  it("redacts nested secret-like fields without removing safe fields", () => {
    const result = redactSecretFields({
      provider: "Binance",
      accessToken: "secret-token",
      nested: { api_secret: "raw-secret", label: "bin_****_7K2A" },
    })

    expect(result).toEqual({
      provider: "Binance",
      accessToken: "[redacted]",
      nested: { api_secret: "[redacted]", label: "bin_****_7K2A" },
    })
  })
})
