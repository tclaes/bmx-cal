# Proposal

## Why

Issue #86: the logo wordmark says "BMX KALENDER" in every language, and since #84 its accessible name does too. The English and French copy, route titles, `index.html` meta tags, the PWA manifest, the legal pages and the e-mails call the app "BMX Calendar" or "BMX Calendrier". The brand name differs between the logo and the text around it, and between languages.

Decision (2026-12-07): the brand is **BMX Kalender** in every language, matching the logo and the `bmxkalender.be` domain.

## What Changes

- Locale strings in en and fr: the brand name becomes "BMX Kalender" (home link label, copyright, About page, install title, guide/FAQ/checklist/tracks doc titles, CTA copy). Generic words such as "personal calendar" and "calendrier" stay translated.
- Route titles and descriptions, the event detail and legal page titles, the legal and news page copy.
- The iCal export's calendar name (`X-WR-CALNAME`) and `PRODID`.
- `index.html` (title, author, Open Graph, Twitter and JSON-LD names) and the manifest `short_name`.
- Sender name and password reset e-mail copy in the `send-contact-email` and `send-password-reset` edge functions. These change only once this is released to master and the edge functions are deployed (`supabase functions deploy send-contact-email send-password-reset`); the frontend release alone does not update the e-mails.
- The logo, the Dutch strings and the push notification fallback title already say "BMX Kalender" and stay as they are.
- Not in this change: the manifest `name` and calendar page heading "BMX Events Calendar" (a description, not the brand name; listed as an exception in the spec), the `author` default of the news table (data, needs a migration), the `bmx-calendar.png` file name.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: adds one brand name across languages.

## Impact

- Code: `src/i18n/locales/{en,fr}.ts`, `src/router/routes.ts`, `src/features/calendar/EventDetailPage.svelte`, `src/features/legal/*`, `src/features/news/NewsPage.svelte`, `src/shared/utils/ical-exporter.ts`, `index.html`, `public/manifest.json`, the two edge functions, tests (`src/tests/brand-name.test.ts`, `src/tests/pwa-functionality.test.ts`, `e2e/fixtures/pages.ts`).
- English and French users see "BMX Kalender" instead of "BMX Calendar" / "BMX Calendrier". Page titles change, which can affect search snippets. No API or data change.
