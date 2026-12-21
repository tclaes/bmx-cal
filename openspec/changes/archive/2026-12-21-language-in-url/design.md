# Design

## Decisions

1. **Dutch keeps the unprefixed addresses** (decided by Tom, 2026-12-21). Existing links and indexed pages stay valid and no redirects are needed. Alternative: `/nl/` for symmetry, at the price of redirecting every address.
2. **No redirect by browser language** (decided by Tom, 2026-12-21). Google advises against it (https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites): crawlers would not see every version. Only a language the visitor chose earlier redirects, and only from a Dutch address.
3. **Pages:** the ones that are prerendered and translated. Races follow once they are prerendered.
4. **Routing with an optional parameter** (`[[lang=lang]]`) instead of a `reroute` hook: it is SvelteKit's documented way, and `entries` gives the build every version explicitly.
5. **The `locale` store stays.** `AppLayout` sets it from the address: in the component script while building (pages render one after another, synchronously, from one shared store) and in `$effect.pre` in the browser, so the new page never renders in the old language.
6. **The redirect and the offered link are decided in `src/app.html`**, before the first paint. The rows for the other languages are in the HTML, hidden, and an attribute on `<html>` shows one, so nothing shifts. The path pattern is filled in from `LOCALIZED_PATH` by `src/hooks.server.ts`, so there is one list of pages.
7. **`replace` on a language switch**, so Back leaves the page instead of undoing the choice.

## Risks

- A plain link to a public page would drop the visitor into Dutch: a scan test fails on it.
- An article without a translation shows its English text at the Dutch or French address; it has no `hreflang` link for that language.
