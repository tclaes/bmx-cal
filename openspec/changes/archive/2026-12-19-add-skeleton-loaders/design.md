# Design

## Context

Findings for issue #205 (2026-12-18, `development` at 7276435): see the table in `proposal.md`. Today there is one loading primitive, `LoadingSpinner` (`src/libs/ui/LoadingSpinner.svelte`). The news list is prerendered through `src/routes/news/+page.server.ts` (build-time `load` with a 10 s `AbortSignal`) and `NewsPage` takes `initialArticles`, shows them at once and swaps in the fresh list. `NewsArticlePage` loads by slug in an `$effect` and shows a spinner meanwhile. `EventDetailPage` uses `createEventLoader`, which shows a cached race at once and otherwise sets `loading`. `SavedCalendarsList` renders nothing while `loading`, and sets `loading = true` again on every `refreshTrigger`, so the block disappears and comes back after each save.

## Goals / Non-Goals

**Goals**
- No empty page or spinner on a direct link to a published news article; article text in the HTML.
- Where data must still load in the browser, a placeholder in the shape and size of the content, so the swap causes no layout shift.
- One small, reusable `Skeleton` that cannot introduce colour literals or ignore reduced motion.

**Non-Goals**
- Skeletons on home, news list, admin, team manager, forms.
- Changing how races are prerendered (`qualify-for-adsense`).

## Decisions

### 1. News articles: universal `load` with `entries()`

`src/routes/news/[slug]/+page.ts` with `prerender = 'auto'`, `ssr = true`, `entries()` returning the slugs of all published articles, and a universal `load`. Same pattern as the race pages in `qualify-for-adsense`.

- `'auto'`, not `true`: a build where `entries()` returns nothing (no articles, or Supabase unreachable) must warn and continue, and with `true` SvelteKit's unseen-route check (`handleUnseenRoutes`) would fail it. `'auto'` also keeps the route in the app for articles published after the build, which `200.html` serves.
- A universal load (not `+page.server.ts`): a server load only exists as `__data.json` files for built slugs, so a new article would fail in the browser.
- The article is read only while building (`building` from `$app/env`), with a timeout like the news list (`AbortSignal.timeout(10_000)`); a failure warns and builds no article pages (the list still links to them, and the app loads them). In the browser `load` does not wait for the network, because SvelteKit renders the page only after `load` resolves: an article that was not built would show an empty page instead of the skeleton.
- `NewsArticlePage` gets `initialArticle` (like `NewsPage.initialArticles`): it renders it at once and loads the article again in its `$effect`; without one it shows the skeleton while that load runs. On a refresh failure it keeps the built article and only logs.
- Hydration: a universal `load` runs again in the browser, so the built article must reach the component there without a request and without a skeleton flash. Implementation starts with a short spike (task 2.2) to pick the way: either pass SvelteKit's `fetch` to the Supabase read so hydration reuses the response inlined in the HTML, or read the built article from data embedded in the page. Acceptance: a prerendered article hydrates with no request and no skeleton, an article published after the build shows the skeleton at once.
- An article that is unpublished after the build: the refresh returns nothing, and the page shows the existing not-found message (the HTML still has the old text until the next release; acceptable, the HTML is rebuilt on every release).
- `getArticleBySlug` gets an optional `signal`, like `getPublishedArticles`.
- Sitemap: add the article addresses. If `qualify-for-adsense` has landed its generated sitemap by then, the prerendered articles join it automatically; otherwise add them to the static one with the scan test.

Alternative: a skeleton only. Rejected: the article is the one page where the content itself is small and static, and AdSense review needs it in the HTML.

### 2. `Skeleton` component

`src/libs/ui/Skeleton.svelte`, exported from `@ui`:

```svelte
<Skeleton shape="line" width="60%" />      <!-- text line, height 1em of its context -->
<Skeleton shape="block" height="5rem" />   <!-- card, image, row -->
<Skeleton shape="circle" size="2.75rem" /> <!-- icon, avatar -->
```

- Renders a `span` with `aria-hidden="true"`, `display: block`, the given size, `border-radius` from tokens (`--border-radius-sm`, full for circle).
- Colour: `--color-surface-hover` on `--color-bg-secondary` surfaces (both existing tokens; no new palette value). The scan test for colour literals covers it.
- Motion: an opacity pulse (about 1.6 s, ease-in-out, infinite) inside `@media (prefers-reduced-motion: no-preference)`; static otherwise. Opacity only, so it composits and causes no layout or paint work.
- Composed skeletons stay in the feature that owns the layout (e.g. a race-row skeleton in `src/features/my-events`), built from the same grid/spacing classes as the real row so they cannot drift in size. No shared "card skeleton" library.
- Plain scoped class names, no BEM.

### 3. Accessibility

The loading region gets `aria-busy="true"` while loading and one visually hidden `role="status"` text (the existing `$t.common.loading`, nl/fr/en). Skeleton shapes are `aria-hidden`. When content arrives, `aria-busy` goes away; nothing else is announced.

### 4. No delay, no minimum time

A skeleton is shown immediately and replaced as soon as data arrives. A skeleton that swaps to content of the same shape reads as calm even when it lasts 100 ms, unlike a spinner, so a 200 ms gate (more state, a blank gap first) is not worth it.

### 5. View transitions

`transitionPage` captures the old page and SvelteKit renders the new one once its code has loaded, so the transition ends on the skeleton (or on cached content). The pulse is slow and opacity-only, so there is no visible double animation. Nothing to change in `view-transition.ts`.

### 6. Where skeletons go

| Place | Skeleton |
|---|---|
| Race detail (`EventDetailPage`, `loader.loading`) | back link stays; a card with header block (type plate + title lines) and two fact lines, same card padding as `.card` |
| News article (`NewsArticlePage`, no built article) | title line, date line, 4 paragraph lines |
| My races (`MyEventsPage`, `loading`) | 4 race-row skeletons in the row grid |
| Saved calendars (`SavedCalendarsList`) | always rendered: section title, then 2 item skeletons on first load, then the list, a translated empty text (only after a successful read with no calendars) or a translated error when the first read fails; a refresh keeps the current list, also when it fails (no `loading = true` on refresh) |

## Implementation notes

- Hydration spike (task 2.2): `getArticleBySlug(slug, fetch, signal?)` reads the REST API with SvelteKit's `fetch`, so the response is inlined in the built HTML (`script[data-sveltekit-fetched]`) and reused on hydration. In the browser `load` reads only on the first load of a prerendered page (it has that script); every other visit returns `{ article: null }` and the page shows the skeleton while it loads. The supabase-client read was replaced, so there is one reader. SvelteKit's build fetch needs `access-control-allow-origin` on the response; Supabase sends it, and the e2e stand-in backend does too.
- Page meta for a prerendered article: `PageMeta` also takes an explicit title and description; the article page passes them through a `meta` snippet once the article is known.
- Sitemap (task 2.6) is deferred to `qualify-for-adsense`: the static `static/sitemap.xml` cannot list slugs that only exist at build time, and that change brings the generated sitemap, which picks up the prerendered articles.
- My races layout: while loading, the type-chip row is laid out with placeholder chips, the saved calendars placeholder is one line (like the empty text), and a stored session (`AuthService.hasStoredSession()`) shows the section while the account is still being checked, so nothing above the list moves when the data arrives.
- Measured (1.5 s API delay, same method as the proposal): news article (built) LCP 0.15 s (was 1.64 s), CLS 0; race detail CLS 0.008 / 0.003; My races CLS 0.039 at 375 px and 0.007 at 1280 px (baseline 0.016 / 0.006). The remaining 375 px shift is the existing heading font swap (the title drops from two lines to one when Barlow Condensed loads), which now moves more content below it; a fallback font with matching metrics is a separate fix.

## Risks / Trade-offs

- Saved calendars: the section is always shown (open question 1), so it takes space on My races also for users who never save a calendar.
- Prerendered article HTML can be up to one release old; the browser refresh fixes the visible text, crawlers see the release's version. Same rule as the news list.
- Build time: one more query and a few extra HTML files (there are few articles).

## Migration Plan

Lands with no data migration. Release as part of the next release; no flag.

## Open Questions

Asked one at a time.

1. **Saved calendars with none saved.** While loading we do not know whether there are any. Options: (a) placeholder, then hide when empty (small shift for users without saved calendars), (b) always show the section with an empty text ("No saved calendars yet"), so the size is stable, (c) keep rendering nothing until loaded (shift for users who have some). Recommendation: (b). **Answer (Tom, 2026-12-18): (b)**, always show the section, with a placeholder while loading and a translated empty text when there are none.
2. **Order with `qualify-for-adsense`.** Build this before or after that change's race pages and `_redirects` rework? Recommendation: before; it is small, and the race skeleton then only covers races added after a release. **Answer (Tom, 2026-12-18): before.**
