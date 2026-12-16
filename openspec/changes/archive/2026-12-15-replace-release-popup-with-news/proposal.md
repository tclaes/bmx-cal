# Proposal

## Why

After an update the app opens a "What's new" popup with the release notes. Tom does not want popups for new releases anymore: they interrupt visitors, even for a small update. The app already has a news section (`/news`, nl/fr/en), and release 1.2.1 already got an article there. Releases should be announced only through such an article, with the most valuable new features.

## What Changes

- **BREAKING (UX)**: the "What's new" popup after an update is removed (`src/layout/WhatsNew.svelte`, `shouldShowReleaseNotes`, the `pwa.whatsNewTitle`/`whatsNewVersion` strings, and the `RELEASE_NOTES` export).
- `notes` in `src/config/release.json` stays, but only `notes.en` is used, as the GitHub Release text. The app no longer shows it.
- Every release with new features gets a news article, added as a migration that inserts into `news` with nl/fr/en texts, applied to production once the release is live.
- The first article covers 1.3.0 and 1.3.1 (`supabase/migrations/20261216000000_add_release_1_3_news.sql`).
- `docs/releases.md` describes how to write and publish the release article.

## Capabilities

### Modified Capabilities

- `app-updates`: release notes are no longer shown after an update.
- `release-process`: a release with new features is announced with a news article.

## Impact

- `src/layout/WhatsNew.svelte` (removed), `src/layout/AppLayout.svelte`, `src/config/version.ts`, `src/config/index.ts`, `src/shared/utils/version-checker.ts`, i18n locales and types, unit tests.
- New migration `20261216000000_add_release_1_3_news.sql` (production data: one news row).
- `docs/releases.md`, `docs/architecture.md`.

## Out of scope

- Generating the article automatically from `release.json`, and an admin screen to write news. Articles stay hand-written migrations, like the 1.2.1 one.
- A badge or notice that points to a new article.

## Open questions

- Should a new article be pointed out somehow (for example a dot on "News"), now that the popup is gone? Not done for now.
