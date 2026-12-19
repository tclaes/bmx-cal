# Tasks

## 1. Skeleton component

- [x] 1.1 `src/libs/ui/Skeleton.svelte` (`shape` line/block/circle, `width`, `height`, `size`), `aria-hidden`, token colours, pulse only under `prefers-reduced-motion: no-preference`; export from `@ui`
- [x] 1.2 Status text from the existing `loading` key (nl/fr/en)
- [x] 1.3 Unit test: renders hidden from assistive tech, sizes applied; stylelint and colour scan pass

## 2. News articles in the HTML

- [x] 2.1 `NewsService.getArticleBySlug(slug, fetch, signal?)` (REST read through SvelteKit's `fetch`, see design notes)
- [x] 2.2 Spike (design 1, Hydration): how the built article reaches the component on hydration without a request or skeleton flash; record the choice in design.md
- [x] 2.3 `src/routes/news/[slug]/+page.ts`: `prerender = 'auto'`, `ssr`, `entries()` (published slugs), universal `load` that reads only while building, with timeout; warn and build none when Supabase is unreachable
- [x] 2.4 `NewsArticlePage`: `initialArticle`, render at once, refresh in the browser, keep the built article on a refresh error, not-found when the refresh finds nothing
- [x] 2.5 Page meta (title, description from the excerpt, canonical) for prerendered articles
- [ ] 2.6 Sitemap: article addresses. Deferred to `qualify-for-adsense`'s generated sitemap (the static sitemap cannot list build-time slugs; see design notes)
- [x] 2.7 Build fixture (`e2e/fixtures/build-data.ts`) already has an article; e2e: article text in the HTML without JavaScript; article published after the build opens through the app

## 3. Skeletons instead of spinners

- [x] 3.1 Race detail: skeleton card while `loader.loading`, `aria-busy` + status
- [x] 3.2 News article: skeleton when there is no built article
- [x] 3.3 My races: race-row skeletons while loading
- [x] 3.4 Saved calendars: section always shown; skeleton on first load, translated empty text (nl/fr/en) only after a successful empty read, translated error when the first read fails, keep the list on refresh and on a failed refresh
- [x] 3.5 Remove `LoadingSpinner` imports that are no longer used

## 4. Verify

- [x] 4.1 e2e with a delayed API: skeleton visible, then content, no spinner on these pages (news article in e2e; race detail, My races and saved calendars in unit tests)
- [x] 4.2 Re-measure CLS and LCP the same way as the proposal table (375 and 1280 px, 1.5 s delay); CLS not higher than the baseline, news article LCP below 0.5 s (met except My races at 375 px, see design notes)
- [x] 4.3 Gates: check, sheriff, stylelint, unit tests, build
