# Design

## Context

`Navigation.svelte` owns `menuOpen`. `MenuButton` binds to it, the `<ul id="mobile-menu">` renders while it is true, and window `keydown` / `resize` handlers plus the link click handler reset it. The menu sits inside the pinned header, below the bar row, and pushes the header taller while open.

## Decisions

- **Inline, not `popover`.** The issue left this open. A `popover` menu would get Escape and light dismiss from the browser and render in the top layer, but it would leave the header's flow and become an overlay, need explicit positioning below the bar, and change focus order and the slide-down animation. That is a visible and behavioural change, and this change promises none. The menu stays an in-flow `<ul>` rendered while open. A move to `popover` can be its own change.
- **No outside-click close.** The issue's draft mentions closing on outside click, but the current menu does not do that. Adding it would be a behaviour change, so it is left out here and not specified.
- **State.** `open` is `$bindable`. `Navigation.svelte` binds the same `menuOpen` to `MenuButton` and `MobileMenu`, so the toggle's `aria-expanded` follows when the menu closes itself.
- **Close behaviour lives in the menu.** The window `keydown` (Escape) and `resize` (1024px and up) handlers move into `MobileMenu`. A plain left click on one of its links sets `open = false` and calls `onnavigate`. A modified click (Ctrl, Meta, Shift, Alt or another button opens a new tab or window) is left to the browser and keeps the menu open, as it did before; `onnavigate` is still called and the parent ignores it.
- **Actions stay with the parent.** `onnavigate(event, path)` and `onsignout(event)` are the parent's existing `handleNav` and `handleLogout`. The menu takes `signedIn` rather than the user object; it only needs to pick sign in or sign out. `items` is already filtered by `visibleNavItems`.
- **Language switcher.** `LanguageSwitcher variant="menu"` handles the locale itself, so the menu needs no locale prop or event.
- **Name and place.** `src/layout/MobileMenu.svelte`, next to `Navigation.svelte`, `NavLink.svelte` and `nav-items.ts`: it uses the app's nav items and i18n, so it is not a generic `@ui` component.

## Risks / Trade-offs

- Desktop link clicks still close the menu in `handleNav`. That is harmless and keeps one handler for both lists.
