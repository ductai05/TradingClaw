import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { SignalExplanationPanel } from "./signal-explanation-panel"

describe("SignalExplanationPanel", () => {
  it("renders fallback copy on error", () => {
    render(
      <SignalExplanationPanel
        error={new Error("failed")}
        loading={false}
        onOpenChange={vi.fn()}
        onRetry={vi.fn()}
        open
      />,
    )

    expect(screen.getByText("Giải thích hiện không khả dụng. Vui lòng thử lại sau.")).toBeDefined()
  })

  it("renders factor summaries", () => {
    render(
      <SignalExplanationPanel
        explanation={{
          signal_id: "sig-1",
          language: "vi",
          explanation: "RSI đang ở vùng quá bán.",
          fallback_used: false,
          factors: [{ feature_name: "rsi_14", shap_value: 0.4, rank: 1 }],
        }}
        loading={false}
        onOpenChange={vi.fn()}
        onRetry={vi.fn()}
        open
      />,
    )

    expect(screen.getByText("RSI đang ở vùng quá bán.")).toBeDefined()
    expect(screen.getByText("rsi 14")).toBeDefined()
  })
})
