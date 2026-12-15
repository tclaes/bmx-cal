# Tasks

## 1. Database and service

- [x] 1.1 Migration: add `short_code`, backfill with today's codes, check length ≤ 4, replace the name uniqueness with the per-team case-insensitive index; apply via Supabase MCP and update `src/types/database.types.ts`, `supabase/test-env/reference-data.sql`, `docs/db.md`
- [x] 1.2 `EventsService`: `createEventType`, `updateEventType`, `getTeamEventTypes` (replaces `getTeamEventType`), duplicate-name check with a clear error
- [x] 1.3 Adapt `TeamManagerDashboard.svelte` to several team types

## 2. Labels

- [x] 2.1 Contrast helper (pure, tested) and token-or-database rule in `race-type.ts`
- [x] 2.2 `TypeLabel.svelte` and `TypeChip.svelte` use database color and code; update callers (calendar, filters, my events, hero, race rows, detail header)
- [x] 2.3 Tests: seeded colors match the tokens, light and dark colors give ≥ 4.5:1, color-literal guard tests still pass

## 3. Admin panel

- [x] 3.1 `EventTypesPanel.svelte` in the admin dashboard: list, add, edit name/color/short code, team selector, duplicate-name message
- [x] 3.2 Texts: the admin and import screens are English-only (no i18n keys exist for them), so the new panel and resolver follow that

## 4. Import

- [x] 4.1 Detect unknown types per group in the import session; remove the first-type fallback for rows with type text
- [x] 4.2 Review UI to create (admin only) or map; block confirm while unresolved; create once on confirm
- [x] 4.3 `analyze-pdf` and `analyze-image`: accept the available type names, drop the hardcoded list from prompts that name types (kept only as the fallback for callers that send no names); pass them from `import.service.ts`; deploy both after the release reaches `master`
- [x] 4.4 Unit tests for matching, grouping and resolution; e2e for the admin panel and unknown type import

## 5. Wrap-up

- [x] 5.1 Update `docs/features.md` and other docs; archive this change in the PR (`/opsx:archive`)
