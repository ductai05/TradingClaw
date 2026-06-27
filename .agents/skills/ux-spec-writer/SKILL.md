---
name: ux-spec-writer
description: Use when turning vague frontend, product, UI, UX, redesign, workflow, page, component, or interaction requests into Spec Kit ready requirements before implementation.
---

# UX Spec Writer

## Purpose

Convert ambiguous UI requests into Spec Kit ready frontend specifications that are testable before code is written.

## Inputs To Collect

- User goal and target user
- Target route, component, or workflow
- Existing screenshots, Figma frame, or design reference if available
- Current pain point and success signal
- Non-goals and constraints
- Data, auth, privacy, and runtime configuration boundaries

## Spec Structure

Write or refine the spec with:

- User scenarios by priority
- User stories with independent tests
- Acceptance criteria in Given, When, Then form
- UI states: loading, empty, error, disabled, optimistic, success, stale, unauthorized
- Edge cases and recovery paths
- Accessibility requirements
- Responsive requirements for 375px, 768px, 1024px, and 1440px
- Performance expectations for loading, chart interaction, rerenders, and network calls
- Security and privacy requirements for tokens, sessions, credentials, logs, and storage
- Out-of-scope section

## Quality Bar

- Make requirements observable in tests or browser QA.
- Separate product intent from implementation details unless the repo architecture already mandates the detail.
- Do not include secrets, tokens, cookies, or private environment values.
- Keep live trading disabled by default and preserve dry-run or paper-trading boundaries.
- Name source docs, specs, or Figma frames used as evidence.

## Clarification Strategy

Ask only questions that change implementation or test scope. If a reasonable default is safe and consistent with the repo, state the assumption and proceed.

## Output

Return a Spec Kit compatible draft or patch plan with:

- Summary
- User stories
- Acceptance criteria
- UI state matrix
- Accessibility and responsive requirements
- Security and privacy constraints
- Non-goals
- Open questions, if any
