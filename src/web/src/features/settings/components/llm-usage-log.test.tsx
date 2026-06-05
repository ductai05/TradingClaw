import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"

import { mockLLMUsageLogs } from "../llm-api"
import { LLMUsageLog } from "./llm-usage-log"

afterEach(() => cleanup())

describe("LLMUsageLog", () => {
  it("renders usage log columns and filters rows", async () => {
    const user = userEvent.setup()

    render(<LLMUsageLog entries={mockLLMUsageLogs} />)

    for (const column of [
      "Timestamp",
      "Model",
      "Agent",
      "Prompt Tokens",
      "Completion Tokens",
      "Total Tokens",
      "Cost",
      "Request ID",
    ]) {
      expect(screen.getByRole("columnheader", { name: column })).toBeDefined()
    }

    await user.type(screen.getByLabelText(/filter usage log/i), "Tutor")

    expect(screen.getByText("Tutor")).toBeDefined()
    expect(screen.queryByText("Monitor")).toBeNull()
  })

  it("renders an empty state when no usage entries exist", () => {
    render(<LLMUsageLog entries={[]} />)

    expect(screen.getByText("No LLM usage recorded")).toBeDefined()
  })
})
