import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { MorningBriefingCard } from "./morning-briefing-card"

describe("MorningBriefingCard", () => {
  beforeEach(() => restoreApiMock())

  it("renders deduped summary items with labels", async () => {
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.latestNewsSummary)
      return {
        summary_type: "DAILY",
        generated_at: "2026-06-04T00:00:00Z",
        status: "READY",
        items: [
          {
            rank: 1,
            headline: "Bitcoin ETF inflows rise",
            sentiment_label: "positive",
            fact_score: 0.91,
            importance_score: 0.95,
            summary_text: "Dòng vốn ETF tăng trong phiên qua.",
          },
        ],
      }
    })

    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MorningBriefingCard />
      </QueryClientProvider>,
    )

    expect(await screen.findByText("Bitcoin ETF inflows rise")).toBeDefined()
    expect(screen.getByText("positive")).toBeDefined()
    expect(screen.getByText("Fact score 0.91")).toBeDefined()
  })
})
