# Design

## Context

The toggle lives inside `Navigation.svelte` with scoped styles. The navigation shows it only below 1024px and owns `menuOpen`, which Escape, resize and link clicks also reset.

## Decisions

- **Name and place.** `MenuButton.svelte` in `src/libs/ui/`, next to the other shared controls. "Hamburger" describes the icon, not the role.
- **State.** `open` is a `$bindable` prop so the navigation keeps owning the state (`bind:open={menuOpen}`) and can still close the menu from Escape, resize and navigation. An optional `ontoggle(open)` callback is there for callers that do not bind.
- **Visibility stays with the caller.** The component is always displayed; `Navigation.svelte` wraps it in a `.menu-toggle` element that it hides at 1024px and up. Scoped styles cannot reach inside the child, and a wrapper avoids a `class` pass-through prop.
- **Reduced motion.** The bars' transition is removed under `prefers-reduced-motion: reduce`; the end state is the same.
- **Styles.** Copied as they are (tokens, 2px bars, 7px offsets), so the icon looks the same.

## Risks / Trade-offs

- One extra wrapper `<div>` in the nav bar. It has no layout effect in the flex row: it sits where the button sat.
