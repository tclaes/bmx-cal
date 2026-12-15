# Design

## Context

Colors and codes for type labels come from `src/shared/utils/race-type.ts`, which maps a type name to one of six tokens (`--race-*-bg/fg/stripe`); any other name is "unknown" (grey, first 3 letters). `event_types` has `id, name, color_code, team_id`; `getTeamEventType` expects one row per team. The import (`src/shared/import/event-types.ts`) matches the file's text fuzzily and falls back to the first available type. `analyze-pdf` has a hardcoded list of type names in its prompt. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:** admins manage types in the UI; labels follow the database; unknown import types are resolved explicitly; several team types per team.

**Non-Goals:** deleting or merging types, team manager type management, translated type names, separate light/dark colors.

## Decisions

- **Short code column.** `event_types.short_code text not null`, backfilled from today's mapping (CV, TC, CW, 3NC, EC, WC) and first 3 letters uppercase otherwise (Training → TRA, Race → RAC, etc., same as the current fallback). Max 4 chars by check constraint.
- **Unique name.** Replace the global unique name with a unique index on `(coalesce(team_id, zero-uuid), lower(name))`, so two teams may reuse a name but public names stay unique. The client checks first and shows a message; the index is the guard. Check existing constraint name in the migration before dropping it.
- **One color, tokens kept.** A `custom_color boolean` column (migration) says whether an admin picked the color. The six built-in types start `false` and keep their token look; every other type is `true` and is drawn from `color_code`. The token key comes from the short code (CV, TC, CW, 3NC, EC, WC), so a rename keeps the look. `updateEventType` sets `custom_color` once the color or short code changes. This avoids hex literals in TypeScript, which the color guard test forbids.
- **Runtime color.** `TypeLabel` takes the type object (name, color, code), sets `--type-color` inline and picks `--type-fg-light` (white) or `--type-fg-dark` (black), whichever contrasts more (at least 4.58:1 on any color), using a WCAG luminance helper in `shared/utils`. Callers that pass only a name lookup the type in the loaded list.
- **Team types.** `getTeamEventTypes(teamId): EventType[]`; the team manager dashboard offers a choice when a team has more than one, defaulting to the first by name.
- **Import review.** After parsing, rows whose raw type text matches no type in `eventTypesForTeam` are grouped by normalized text. Each group gets a resolution (create new or map to existing); admins see both, others only map. Confirm is blocked while a group is unresolved. Creation happens once, at confirm, before inserting events. The first-type fallback in `assignDefaultEventTypes` is removed for rows that had a raw type. Rows with no type text at all still take the first available type, as before.
- **analyze-pdf and analyze-image.** The client sends `eventTypes: string[]` (names available to the import); the prompt lists them and says to return the document's own wording when none fit. The hardcoded list is deleted, except as a fallback for a caller that sends no names (a tab opened before the release). Both edge functions deploy only after merge to `master`.

## Risks / Trade-offs

- Fuzzy matching may still wrongly match a new type to an old one (existing behavior); the review shows the match so it can be changed.
- Admin-chosen colors can clash with the dark theme; mitigated by computed text color and the stripe, not by a separate theme color.
- Edge function deployed later than the frontend: the old prompt keeps working because unknown names go through the review.
