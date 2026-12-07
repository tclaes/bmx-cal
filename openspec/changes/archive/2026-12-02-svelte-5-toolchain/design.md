# Design

## Context

See proposal.md - Why. Before this change (the parent of the commit that merged #80) the app has 66 Svelte 4 components (13 use `createEventDispatcher`, 4 use slots, 25 use `export let`, 32 use `$:`), one `<svelte:component>` in `src/router/RouteOutlet.svelte`, and is mounted with `new App({ target })` in `src/main.ts`. Unit tests render components with `@testing-library/svelte` and seven test files listen to component events with `component.$on(...)` or update props with `component.$set(...)`. Before this change `vite.config.ts` set `resolve.conditions` to `['browser']` under vitest and to `[]` otherwise.

## Goals / Non-Goals

**Goals:**
- `npm ci` installs cleanly, and check, sheriff, stylelint, unit tests, build and mock E2E pass on Svelte 5 + vite 8.4.
- Components keep their current Svelte 4 syntax and behaviour.

**Non-Goals:**
- Runes migration or replacing `createEventDispatcher`, slots or `$:` (follow-up issue).
- Turning on Svelte 4 compatibility shims globally.

## Decisions

**Run components in Svelte 5's legacy mode, not migrated.** Svelte 5 compiles Svelte 4 syntax per component (any component without runes is legacy), so the upgrade can land without touching 66 components. Alternative: `npx sv migrate svelte-5` across the codebase in the same PR. Rejected: it turns a deploy fix into a large review, and the user chose toolchain first.

**Mount with `mount()`; no `compatibility.componentApi: 4`.** Only `src/main.ts` and the tests use the class API. Changing those few call sites is cheaper than keeping a deprecated compatibility flag that would have to be removed again later. Nothing reads the exported `app` instance, so `main.ts` can export the `mount()` result as it does today.

**Tests listen to events through the mount `events` option and update props with `rerender`.** In Svelte 5 a mounted component has no `$on`/`$set`. Svelte 5's `mount` still accepts an `events` map for legacy components that dispatch, and `@testing-library/svelte` passes it through from `render(Component, { props, events })`. `component.$set(props)` becomes `rerender(props)`. The tests keep asserting the same `detail` values, so they still prove the dispatch contract that the runes follow-up will later replace with callback props. Alternative: assert through a wrapper component. Rejected as more code for the same check.

**Fix compiler findings in place, minimally.** Svelte 5 is stricter about invalid HTML nesting and warns about self-closing non-void tags and some a11y cases. Each finding is fixed in the component it names, without restyling or restructuring.

**Keep Vite's default client conditions for every run.** Since Vite 6, `resolve.conditions` replaces Vite's defaults instead of adding to them. The old `[]` outside vitest therefore removed `browser`, and the dev server served Svelte's server build, where `mount()` throws. Setting `[...defaultClientConditions]` (which includes `browser`) for dev, build and vitest gives every run the same resolution Vite would pick without the option. Alternative: drop the option outside vitest. Rejected: two code paths for the same need, and vitest still needs `browser` listed.

**Lockfile regenerated from a clean install.** Install the new versions from a clean `node_modules`, so no stale vite 5 or nested vite 8.1.5 stays in the lockfile; check with `npm ls vite` that a single vite 8.4.x is used.

## Risks / Trade-offs

- [Behaviour changes in legacy mode, e.g. event timing, whitespace handling, `$:` ordering] → Full unit suite plus mock E2E (115 tests, including mobile and axe) must pass; anything that differs is fixed and noted in tasks.
- [`events` mount option is deprecated in Svelte 5] → Acceptable for now; the runes follow-up replaces dispatch with callback props and these tests with prop handlers.
- [Netlify builds on Node from `.nvmrc`; vite 8 needs a current Node] → The project already requires Node ≥24. Not yet checked on Netlify: the site builds no pull requests, so the first `development` deploy after merging is that check.
- [Resolve conditions now apply to dev and build, not only tests] → They equal Vite's own defaults, so production resolution is what Vite picks without the option; the build, the production preview and the mock E2E suite confirm it.
- [Production differs from local build] → The production build was checked locally with `vite preview`; Netlify itself first builds this change on the `development` deploy after merging, and the task list's workflow follow-up checks that deploy.

## Migration Plan

Merge into `development`; the next development deploy proves the fix. Rollback is reverting the PR, which brings back the broken install, so rollback means fixing forward.
