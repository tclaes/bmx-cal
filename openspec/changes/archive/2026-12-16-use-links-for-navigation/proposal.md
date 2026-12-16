# Proposal

## Why

The footer and many in-app calls to action navigated with `<button onclick={() => navigate(...)}>`. A button is an action, not a link: screen readers announce "button", the items are missing from the links list, Cmd/Ctrl/middle-click and "Open link in new tab" do nothing, there is no URL to copy or preview, and crawlers (search engines, the AdSense crawler) cannot follow them to pages such as `/about`, `/guide`, `/news`, `/privacy-policy` and `/terms`. Four links that were already `<a href>` always called `preventDefault()`, so a modified click did not open a new tab either.

Tracks GitHub issue 203.

## What Changes

- New generic `Link` component (`src/libs/ui/Link.svelte`): renders `<a href>`; a plain left click on an in-app link navigates client-side, a modified or middle click is left to the browser; absolute URLs and `external` open in a new tab with `rel="noopener noreferrer"`; an optional `onclick` runs first; variants `inline`, `footer`, `primary`, `secondary` and `plain`; passes through `class` and `aria-*`; visible focus style.
- `Button` with an in-app `href` follows it client-side the same way.
- Footer: the seven page items are links; cookie settings and the version check stay buttons. The footer's BEM class names are replaced by short scoped class names.
- All page navigation listed in the issue (auth pages, about, get in touch, guide pages, news article, account card, selection bar, cookie banner, event detail) uses `Link` or `Button href`.
- Unit tests for `Link`; e2e tests for footer links, client-side navigation without a reload and Ctrl-click opening a new tab.

## Capabilities

### Modified Capabilities

- `site-navigation`: page navigation uses real links.

## Non-goals

- The header links (`NavLink`) already use `<a href>` with modified-click handling and are not changed.
- BEM class names outside the footer (update dialog, install prompt, cookie banner buttons, about page, profile, editors) stay for a separate follow-up.
