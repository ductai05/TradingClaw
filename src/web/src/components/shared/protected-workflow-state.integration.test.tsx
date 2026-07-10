import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ProtectedWorkflowState } from "./protected-workflow-state"

const workflowStates = [
  ["dashboard", "network-error", "Dashboard data unavailable"],
  ["bots", "validation-error", "Bot simulation needs review"],
  ["settings", "unauthorized", "Settings require authentication"],
  ["profile", "error", "Profile unavailable"],
  ["market", "error", "Market stream unavailable"],
] as const

describe("protected workflow state integration copy", () => {
  it.each(workflowStates)(
    "renders %s scoped state through the shared component",
    (_workflow, status, title) => {
      render(
        <ProtectedWorkflowState
          description={`${title} description`}
          status={status}
          title={title}
        />,
      )

      expect(screen.getByText(title)).toBeDefined()
      expect(screen.getByText(`${title} description`)).toBeDefined()
    },
  )
})
