# Implementation Plan: Frontend Correction Contracts

**Branch**: `011-frontend-polish-and-api-integration`

**Date**: 2026-06-02

**Spec**: `specs/011-frontend-polish-and-api-integration/spec.md`

**Canonical Plan**: `specs/011-frontend-polish-and-api-integration/implementation_plan.md`

**Status**: Compatibility pointer

## Purpose

This file is retained because the local Speckit helper scripts still look for `plan.md`. For this workflow, `implementation_plan.md` is the canonical implementation plan.

## Scope Resolution

The earlier broad 011 frontend polish and API integration plan is baseline context only for this correction workflow. It is not the active implementation plan for the current task generation or analysis pass.

Active correction-slice scope is limited to:

- Profile API current-user path correction from `/profile` to `/profiles/me`.
- Market workspace layout removal of `WatchlistSidebar` and expansion of the Candlestick Chart plus AI Signal Panel grid.
- Suppression of the `Market stream is stale.` timeout toast while preserving inline stale state.
- Notification preference persistence under `tradingclaw-notification-preferences`.
- API Credentials terminology, Add Credential info toast behavior, and preserved empty-state title.

## Required Reading

Use these artifacts for implementation and consistency checks:

- `specs/011-frontend-polish-and-api-integration/spec.md`
- `specs/011-frontend-polish-and-api-integration/implementation_plan.md`
- `specs/011-frontend-polish-and-api-integration/tasks.md`
- `specs/011-frontend-polish-and-api-integration/contracts/frontend-correction-contract.md`
- `specs/011-frontend-polish-and-api-integration/data-model.md`
- `specs/011-frontend-polish-and-api-integration/research.md`

## Constitution Check

The canonical plan records the active constitution check. This compatibility pointer adds no backend code, database scripts, live-trading behavior, raw secret exposure, ad hoc HTTP clients, or ad hoc runtime WebSocket clients.
