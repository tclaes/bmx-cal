# Proposal

## Why

Issue #205 asked where skeleton loaders should replace spinners. Since `migrate-to-sveltekit` phase 2, the home page and the news list are prerendered with the data of the build and refresh in place, so they no longer show a spinner or measurable layout shift. Measured on 2026-12-18 (production build, every API call delayed 1.5 s, 375 px and 1280 px, Chromium):

| Page | CLS | LCP | While loading |
|---|---|---|---|
| Home (signed out) | 0 | 0.15-0.26 s | baked list |
| News list | 0 | 0.13 s | baked articles |
| News article, direct link | 0-0.003 | 1.64 s | empty page, then spinner |
| Race detail, direct link | 0.003-0.008 | 1.64 s | back link + spinner |
| My races (signed in) | 0.006-0.016 | 0.12 s | title + spinner |

Three spinners are left on pages people open from a link or use often, and the saved calendars block renders nothing until it has loaded, then appears. A news article opened from a shared link is the worst case: an empty page for as long as the API takes, and no article text in the HTML for search engines or AdSense (issue #226).

## What Changes

- **News articles in the HTML.** Prerender `/news/<slug>` for every published article at build time, in Dutch, like the news list, and load the article again in the browser so edits show without a release. Articles published after the build keep working through the app.
- **A `Skeleton` component** in `src/libs/ui`: grey placeholder shapes (line, block, circle) in the size of the content they stand for, from colour tokens, with a slow pulse only when the visitor does not prefer reduced motion, hidden from screen readers, with one status text for the region.
- **Skeletons instead of spinners** on: the race detail page (a race not in the loaded list and not prerendered), the news article page (an article not prerendered), the My races list, and the saved calendars block.
- **Saved calendars keep their place.** The block shows a placeholder while it loads and keeps its list on a refresh, instead of disappearing and coming back.

## Non-goals

- Home and news list: no skeleton; they are prerendered (spinner stays only for a build without data).
- Admin and team manager pages keep their spinners (internal users).
- Button busy states and the document import spinner stay as they are.
- No static shell in `app.html` for app-only routes.
- No delay or minimum display time for skeletons (see design).
- Race pages in the HTML are part of `qualify-for-adsense`, not this change; the race skeleton covers races that are not prerendered.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `prerendered-pages`: news article pages are prerendered.
- `design-system`: skeleton placeholder.
- `event-detail`: loading placeholder instead of a spinner.
- `my-calendar`: loading placeholders for the race list and saved calendars.

## Impact

- Code: `src/libs/ui/Skeleton.svelte` (+ export from `@ui`), `src/routes/news/[slug]/+page.ts` (prerender, `entries`, universal `load`), `NewsArticlePage.svelte`, `EventDetailPage.svelte`, `MyEventsPage.svelte`, `SavedCalendarsList.svelte`, i18n (one loading status text, nl/fr/en), static sitemap or generated sitemap (`/news/<slug>`).
- Interplay with `qualify-for-adsense`: its `_redirects` list of app-only routes must keep `/news/*` and `/events/*` going to `200.html` for content added after the build.
- Build: one extra Supabase read per build (published articles), with the same timeout as the news list.
- Tests: unit tests for the article load and the skeleton states; e2e for a prerendered article without JavaScript and a skeleton on a slow API.
