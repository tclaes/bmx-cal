# Tasks

## 1. Database

- [ ] 1.1 Migration: `calendar_feed_tokens` table (incl. `locale`) with owner-only select RLS, cascade on user delete
- [ ] 1.2 `reset_calendar_feed_token(p_locale)` and `set_calendar_feed_locale(p_locale)` (security definer): create or replace the caller's token, set its language
- [ ] 1.3 `personal_calendar_feed_events(p_token, p_from)` (security definer, executable by anon): the token's selected events in the period, with event type and location, team events only while the user is in the team; tells an unknown token apart
- [ ] 1.4 Feature flag row `personal_calendar_feed`, off
- [ ] 1.5 Database tests: unknown token, reset token, another user's events never returned, team member left, empty selection

## 2. Edge function

- [ ] 2.1 `supabase/functions/personal-calendar-feed` (`verify_jwt = false` in `supabase/config.toml`): flag check, keyset paging, `generateICalContent`, responses as in the design table
- [ ] 2.2 Feed texts per locale (nl, fr, en) next to the function, with a test that every locale has every text
- [ ] 2.3 Redirect `/feed/:token/calendar.ics` in `public/_redirects`
- [ ] 2.4 Tests: locale texts, 200 with events, 200 empty, 404 unknown/reset/flag off, 503 on database error, HEAD, 405, headers (`private`, `noindex`)

## 3. Page

- [ ] 3.1 `SubscribeMyCalendar.svelte` on the personal calendar page for signed-in users while the flag is on: Google, Apple, copy link with fallback field, reset with confirmation
- [ ] 3.2 i18n texts in nl, fr and en
- [ ] 3.3 Component tests: hidden when signed out or flag off, token created on first open, copy states, reset shows the new link
- [ ] 3.4 e2e (mocked): signed-in user opens the block and copies the link

## 4. Rollout

- [ ] 4.1 Tom checks the feed with the flag on in Google Calendar and Apple Calendar, including a reset
- [ ] 4.2 Archive this change in the implementing PR and sync the specs
