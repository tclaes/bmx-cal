# Proposal

## Why

Public pages are prerendered since `migrate-to-sveltekit`, but only in Dutch: French and English appear after the app starts in the browser. Search engines index only the Dutch text, so French-speaking visitors cannot find the site in French (issue #225).

## What Changes

- **An address per language** for the home page, guide, FAQ, race day, tracks, about, news list and news articles: Dutch without a prefix, French under `/fr`, English under `/en`. Each is prerendered in its language with its own title, description, canonical and `hreflang` links.
- **The language select** goes to the same page in the other language.
- **A returning visitor** who chose French or English is sent from a Dutch address to their own version. **A first-time visitor** gets a link in their browser language, no redirect.
- **The sitemap** lists every version.

## Non-goals

- Race pages (`/events/<id>`): `qualify-for-adsense` prerenders them at one address; language versions can follow.
- App pages (sign-in, my races, profile, admin) keep one address.
- The legal texts exist in English only and keep one address.

## Capabilities

### Modified Capabilities

- `language-switch`: the address decides, the select changes the address, the browser language is offered.
- `prerendered-pages`: one HTML page per language, linked for search engines.

## Impact

- Code: `src/i18n/paths.ts`, `src/params.ts`, `src/routes/[[lang=lang]]/`, `src/app.html`, `src/hooks.server.ts`, `AppLayout`, `LanguageSwitcher`, `LanguageSuggestion`, `PageMeta`, every in-app link to these pages, the generated sitemap and `static/_redirects`.
- Visitors with a French or English browser who never used the language select used to get their language automatically; on public pages they now see Dutch with a link, once.
- Google Analytics counts `/faq` and `/fr/faq` as different pages.
