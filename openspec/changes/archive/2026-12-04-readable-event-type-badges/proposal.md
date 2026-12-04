# Proposal

## Why

Issue #85: the event-type badges on the team-manager event form and in the admin event list draw their text in the event type's own `color_code`, on a 20% tint of that colour. For light or mid-tone colours the text fails WCAG AA contrast (axe `color-contrast`, serious). The colour comes from data, so the result changes per event type and nothing protects colours admins add later. The team-manager axe test added in #84 excludes `.type-badge` until this is fixed.

## What Changes

- Add a shared `EventTypeBadge` to `src/libs/ui`: the name in `--color-text-primary` on a neutral, token-styled pill, with the event type colour shown only as a dot (non-text accent).
- Use it in `TeamManagerDashboard.svelte` (`.type-badge`) and `AdminDashboard.svelte` (`.event-badge`), removing both inline `style` copies.
- Remove the `.type-badge` exclusion from the team-manager axe test and add an axe test for the admin event list.

Non-goals: validating the colours admins can pick; changing `TypeLabel` / `TypeChip`, which use race-type tokens; a contrast-computing helper.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: adds the event-type badge requirement.

## Impact

- Code: `src/libs/ui/EventTypeBadge.svelte` (new), `src/libs/ui/index.ts`, `src/features/team-manager/TeamManagerDashboard.svelte`, `src/features/admin/AdminDashboard.svelte`, `e2e/specs/a11y.spec.ts`, a unit test in `src/tests`.
- The badges look different (neutral pill with a colour dot). No API or data change.
