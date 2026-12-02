# Proposal

## Why

Development deploys on Netlify fail at "Install dependencies" since Aikido's PR #78 raised `vite` to `^8.1.7`: `@sveltejs/vite-plugin-svelte` 3.1.2, the last plugin line for Svelte 4, only accepts vite 5, so `npm ci` stops with `ERESOLVE`. CI on #78 failed the same way. Going back to vite 5 is not a real option: vite 5 has had no release since 5.4.21 (October 2025), and Aikido flagged a critical dev-server flaw (AIKIDO-2026-137384, crafted `/@id/` URLs read files outside `server.fs.allow` and run code). Aikido's fix range `^8.1.7` starts at the first vite 8 release it lists as patched; this change uses 8.4.1, the current release, which includes that fix. Every plugin line that supports a newer vite needs Svelte 5, so the toolchain has to move to Svelte 5.

## What Changes

- Raise the build toolchain: `svelte` ^5.60, `@sveltejs/vite-plugin-svelte` ^7.3, `vite` ^8.4.1, `svelte-check` ^4.7, `svelte-eslint-parser` ^1.13, `@tsconfig/svelte` ^5.0.9; `@testing-library/svelte` stays on 5.4.x, which supports Svelte 5. Regenerate `package-lock.json` so `npm ci` installs without `--legacy-peer-deps`.
- Mount the app with Svelte 5's `mount()` instead of `new App()` in `src/main.ts`.
- Update the seven unit-test files that use the removed component API (`component.$on`, `component.$set`) to the Svelte 5 equivalents.
- Fix whatever else Svelte 5 reports in the existing components (compiler errors, new warnings, svelte-check findings), keeping the Svelte 4 syntax.
- Update the stack line in `openspec/config.yaml` and the tech stack in `AGENTS.md` from Svelte 4 to Svelte 5.
- Not in scope: converting components to runes (`$props`, `$state`, `$derived`, callback props instead of `createEventDispatcher`, snippets instead of slots). That becomes a follow-up GitHub issue.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a toolchain change; what users see and do stays the same, so the change sets `skip_specs: true`.

## Impact

- `package.json`, `package-lock.json`: dependency versions.
- `src/main.ts`: app mount.
- `src/tests/`: `a11y-fixes`, `checkbox-item`, `race-row`, `calendar-screens`, `dropdown`, `type-chip`, `selection-bar` tests.
- Any of the 66 `.svelte` components that Svelte 5 rejects or warns about.
- `vite.config.ts`: `resolve.conditions` keeps Vite's default client conditions (since Vite 6 the list replaces the defaults, and the old `[]` dropped `browser`), and `__dirname` becomes `import.meta.dirname`.
- `tsconfig.json`: `noEmit` and no project reference, so svelte-check 4 reports no emit conflicts; `npm run check` still type-checks `tsconfig.node.json` separately.
- `src/router/routes.ts`: `ComponentType` becomes Svelte 5's `Component` type.
- `openspec/config.yaml`, `AGENTS.md`: stack description.
- Netlify: development deploys work again once this lands. The `bmxkalender` site builds only `master` and `development`, not pull requests, so the first Netlify build of this change is the `development` deploy after merging.
