# Design

## Context

- The public feed is the edge function `supabase/functions/calendar-feed` (`verify_jwt = false`), served on `bmxkalender.be/calendar.ics` through `public/_redirects`. It reads with the anon key, so RLS decides what is public, pages through the events with keyset paging, builds the text with `_shared/ical.ts` (`generateICalContent`) and answers `503` instead of an empty calendar when the read fails. `Cache-Control: public, max-age=3600`.
- A signed-in user's selection is stored in `user_event_selections (user_id, event_id)` with owner-only RLS. Signed-out visitors keep their selection in `localStorage`.
- Saved named calendars are snapshots in `user_calendars` / `user_calendar_events`.
- The `SubscribeCalendar.svelte` block (Google, Apple/webcal, copy link) is shown next to the public calendar.

## Goals / Non-Goals

**Goals:** a private feed of the user's own selection that calendar apps can poll without signing in, that the user can revoke, and that behaves exactly like the public feed for each entry.

**Non-goals:** see the proposal.

## Decisions

### Address: a secret token in the path

Calendar apps (Google, Apple, Outlook) only fetch a plain URL and cannot send credentials, so the address itself is the credential. Each user has at most one active token: 32 random bytes from `gen_random_bytes`, written as base64url (43 characters). That is far beyond guessing.

The address is `https://bmxkalender.be/feed/<token>/calendar.ics`. Netlify only binds placeholders to whole path segments, so the token is its own segment; the redirect is `/feed/:token/calendar.ics  https://<project>.supabase.co/functions/v1/personal-calendar-feed?token=:token  200`. The `.ics` ending keeps calendar apps that look at the extension happy.

Alternative considered: a signed URL (JWT with the user id). Rejected: it cannot be revoked without a deny list, and it would expire.

### Storage: `calendar_feed_tokens`

```
calendar_feed_tokens (
  user_id    uuid primary key references auth.users on delete cascade,
  token      text not null unique,
  locale     text not null default 'nl' check (locale in ('nl', 'fr', 'en')),
  created_at timestamptz not null default now()
)
```

- One row per user; a reset replaces the token in place, so the old address stops working at once.
- RLS: the owner can select their row. Insert, update and delete go only through two security definer functions that take the user from `auth.uid()`:
  - `calendar_feed_token(p_locale)` returns the caller's token, creating the row on first use (one `insert … on conflict` statement, so two devices opening the block at once get the same token), and stores `p_locale`. The page calls it each time the user opens the block, so users who never use the feature get no row.
  - `reset_calendar_feed_token(p_locale)` replaces the token and returns the new one.
- `locale` is the language of the added text in the feed: the app language at the last open or reset of the block.
- Implementation note: the original design had a separate `set_calendar_feed_locale(p_locale)` and let the page call the reset function on first use. One get-or-create function replaced both, so first use cannot race into two tokens and the page needs one call per open.
- Account deletion removes the row through the cascade, so the address stops working.
- The token is stored as is, readable only by its owner, so the page can show the same address again on another device. Storing only a hash would force a reset each time the user wants to see the link; the token only protects a race list, which a database leak would expose anyway.

### Reading: a security definer function, anon key in the edge function

Two functions, both security definer, `search_path = ''` and executable by `anon`:

- `personal_calendar_feed_locale(p_token text)` returns the token's locale, or null for an unknown token. This is how the edge function tells "unknown address" from "empty selection".
- `personal_calendar_feed_events(p_token text, p_from date)` returns the events in the token owner's selection dated on or after `p_from`, as flat rows with the event type name and location fields the public feed uses (the type and location are joined inside the function, so a team event's type is not hidden by the anon role's RLS). An unknown token returns no rows.

The edge function `personal-calendar-feed` (`verify_jwt = false`) keeps using the anon key: no service role key in a public endpoint. A token that is not 43 base64url characters gets a 404 without a database read. It reads the flag, then the locale, then pages through the events function's rows (filter, order by date and id, and limit applied by PostgREST: same keyset paging and 1000-row limit as the public feed) and calls `generateICalContent` with the texts of the token's locale (see Language). `generateICalContent` got a `calendarName` option for this; the public feed keeps `BMX Kalender`.

Alternative considered: the edge function with the service role key reading the tables directly. Rejected: one bug would expose every user's data; the function keeps the query narrow.

### Responses

| Case | Status | Body |
|---|---|---|
| Valid token | 200 `text/calendar; charset=utf-8` | the calendar, possibly with no events |
| Valid token, empty selection | 200 | a valid calendar without events (the user really has none) |
| Unknown or reset token | 404 `text/plain` | short text, no calendar |
| Feature flag off | 404 | as unknown token |
| Database error | 503 | no calendar, as the public feed |
| Method other than GET/HEAD | 405 | |

`Cache-Control: private, max-age=900`: the feed is personal, so no shared cache may keep it, and 15 minutes is enough given that calendar apps poll every few hours at best. The response has `X-Robots-Tag: noindex`.

### Content

Same rules as the public feed: period from 1 January of the previous year (Brussels time), cancelled races kept with the cancelled prefix, all-day races without a start time, the stable `UID` of `_shared/ical.ts`. Because the UID is the same as in the public feed and the export, a user who subscribes to both feeds sees the race twice (in two calendars) but never duplicates inside one calendar.

Team events in the selection are only included while the user is still a member or manager of that team (checked in the function), so leaving a team removes its events from the feed.

### Language

The added text follows the token's locale (Tom, 2026-12-16), unlike the public feed, which is always Dutch:

| Text | nl | fr | en |
|---|---|---|---|
| Calendar name | BMX Kalender – Mijn wedstrijden | BMX Kalender – Mes courses | BMX Kalender – My races |
| Cancelled prefix | `AFGELAST: ` | `ANNULÉ : ` | `CANCELLED: ` |
| Description | BMX-wedstrijden van bmxkalender.be | Courses BMX de bmxkalender.be | BMX races from bmxkalender.be |

The type line uses the event type's name as stored: event types have no translated names. Titles, locations and descriptions stay as stored. The edge function keeps these texts in a small table next to it (Deno cannot import the app's i18n modules); a test checks that every locale has every text. Final wording to check by Tom in review.

### Page

A new `SubscribeMyCalendar.svelte` next to the selection bar on the personal calendar page, for signed-in users only and only while `personal_calendar_feed` is on. It reuses the layout and copy states of `SubscribeCalendar.svelte` (Google link, webcal link, copy link with fallback field) and adds "Reset link" with a confirmation in a native modal `<dialog>` (the safe "Keep link" has focus first), because a reset breaks the subscription on every device. The block asks for the token when it is opened, not when the page loads. Texts in nl, fr and en. The calendar app delay note is the same as for the public feed.

### Feature flag

`personal_calendar_feed` in the `feature_flags` table, off by default. When off: no block on the page, and the edge function answers 404 for every token (it reads the flag with the anon key; a failed flag read counts as off, fail closed). Turning it on and off needs no deploy.

## Risks / Trade-offs

- A leaked address shows that person's race list until they reset it. Mitigation: unguessable token, reset button, `private` caching, `noindex`, and the page explains the link is personal.
- Calendar apps keep polling an address after a reset or account deletion; they get 404, which Google and Apple show as a failed subscription. Acceptable: that is the point of a reset.
- Netlify and Supabase access logs contain the token. Both are owner-only.
- A security definer function callable by anon is a sensitive surface. Mitigation: it takes only a token, returns only the fields the public feed already shows, and has tests for unknown, reset and other users' tokens.

## Migration Plan

1. Migration (`20261217220000_create_personal_calendar_feed.sql`): table, RLS, the four functions, the feature flag row (off).
2. Deploy the edge function, add the redirect.
3. Ship the page block (hidden by the flag).
4. Tom tests with the flag on in production with his own account in Google and Apple Calendar, then leaves it on.

Rollback: turn the flag off. The table can stay.

## Open Questions

1. ~~**What does the feed contain?**~~ Decided (Tom, 2026-12-16): the live selection (starred races). Saved named calendars get no feed in this change.
2. ~~**Token storage:**~~ Decided (Tom, 2026-12-16): stored as is, readable only by its owner, so the same link can be shown again on every device.
3. ~~**Team events:**~~ Decided (Tom, 2026-12-16): included while the user is a member or manager of the team.
4. ~~**Language of added text:**~~ Decided (Tom, 2026-12-16): the user's language, stored with the token (see Language).
5. ~~**Cache time:**~~ Decided (Tom, 2026-12-16): `private, max-age=900` (15 minutes).
6. ~~**Feature flag:**~~ Decided (Tom, 2026-12-16): a new flag `personal_calendar_feed`, off by default.

All six are decided. Still open for review: the final wording of the feed texts per language (see Language).
