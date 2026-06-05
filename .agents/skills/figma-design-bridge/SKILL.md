---
name: figma-design-bridge
description: Use when connecting TradingClaw frontend work to Figma design context, Figma MCP, selected frames, design tokens, component mapping, wireframes, FigJam flows, or markdown design fallbacks.
---

# Figma Design Bridge

## Purpose

Connect frontend implementation to Figma when Figma tools are available, while preserving the repo design system when Figma and code disagree.

## Detect Availability

First check tool availability with:

```text
tool_search: select:use_figma,get_screenshot,get_metadata,create_new_file,generate_diagram,search_design_system
```

If no Figma tools are exposed, do not pretend Figma MCP is installed. Create markdown wireframes, token notes, and implementation mapping instead.

## If Figma Tools Are Available

- Load the mandatory Figma skill before any `use_figma` call.
- Inspect the selected frame or file before writing.
- Extract layout, spacing, typography, color, component, token, responsive, and state details.
- Map Figma components to `src/web/src/components/ui`, `components/shared`, and feature components.
- Capture screenshots or metadata for evidence.
- Return created or modified node IDs for any Figma write.

## Design System Reconciliation

- Do not blindly recreate Figma if it conflicts with shadcn/ui, Radix, Tailwind tokens, or established TradingClaw components.
- Prefer adapting Figma intent into existing components and CSS variables.
- Add tokens only when the need is cross-cutting and documented.
- Flag conflicts between Figma and repo behavior as decisions, not silent rewrites.

## Wireframes And Scenarios

When asked to create wireframes or flows:

- Use Figma or FigJam only if the callable tools are available.
- Keep early artifacts low fidelity unless the user requests high fidelity.
- If tools are unavailable, create markdown wireframes with route, layout regions, states, and acceptance criteria.

## Output

Report:

- Figma tool status
- Frames or files inspected
- Tokens and components extracted
- Repo component mapping
- Conflicts and decisions
- Implementation notes or markdown fallback
