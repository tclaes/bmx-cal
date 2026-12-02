# Tasks

## 1. Dependencies

- [x] 1.1 Set `svelte` ^5.60.0, `@sveltejs/vite-plugin-svelte` ^7.3.2, `vite` ^8.4.1, `svelte-check` ^4.7.9, `svelte-eslint-parser` ^1.13.0 and `@tsconfig/svelte` ^5.0.9 in `package.json`, keeping `@testing-library/svelte` on 5.4.x; verify `npm install` from a clean `node_modules` succeeds without `--legacy-peer-deps`
- [x] 1.2 Verify the lockfile installs as CI and Netlify do: `rm -rf node_modules && npm ci` succeeds, and `npm ls vite` shows a single vite 8.4.x with no vite 5 or vite 8.1.x left

## 2. App and build

- [x] 2.1 Mount the app with `mount(App, { target })` from `svelte` in `src/main.ts`; verify `npm run build` succeeds and `npm run preview:build` serves the calendar without console errors
  - `npm run preview:build` itself stops at the existing "Missing Supabase environment variables" check, because there is no Supabase env locally. Ran the same build and `vite preview` with dummy `VITE_SUPABASE_*` values instead: the calendar page renders ("BMX Events Calendar", filters, navigation) and the only console errors are requests to the fake Supabase host plus a service-worker registration that the in-app test browser refuses (`sw.js` is served with 200 and unchanged here). The mock E2E suite (5.1) loads every page on the dev server.
- [x] 2.2 Fix every Svelte 5 compiler error and warning in the components without changing their syntax style or look; verify `npm run build` prints no Svelte warnings and `npm run check` passes
  - Fixed: self-closing `<span>`/`<textarea>` in RaceRow, EventEditor and TeamManagerDashboard; unused `.notif-no-types` selector in MyEventsPage; removed the `<nav>` click handler in Navigation, which only closed the menu for clicks outside the nav and so could never fire (Escape and the menu button still close it); `ComponentType` → `Component` in `src/router/routes.ts`; `noEmit` and no project reference in `tsconfig.json`, since svelte-check 4 reports emit conflicts (`tsc -p tsconfig.node.json` still runs in `npm run check`).
- [x] 2.3 Adjust `vite.config.ts` or `svelte.config.js` only if the new plugin requires it; verify `npm run sheriff` and `npm run stylelint` still pass
  - Needed: since Vite 6, `resolve.conditions` replaces Vite's defaults, so the old `[]` outside vitest dropped `browser` and dev served Svelte's server build (`mount(...)` is not available on the server). Now `[...defaultClientConditions]` for every run. Also `__dirname` → `import.meta.dirname`, which vite 8 warns about.

## 3. Unit tests

- [x] 3.1 Replace `component.$on(...)` with the `events` render option and `component.$set(...)` with `rerender(...)` in the a11y-fixes, checkbox-item, race-row, calendar-screens, dropdown, type-chip and selection-bar tests, keeping each assertion on the dispatched `detail`; verify those seven files pass
- [x] 3.2 Fix any other unit test Svelte 5 breaks, recording each behaviour difference found here; verify `npm test` passes in full
  - No other test broke: 637 passed, 5 skipped.

## 4. Docs and project context

- [x] 4.1 Change the stack from Svelte 4 to Svelte 5 in `AGENTS.md` and in the `context` of `openspec/config.yaml`, noting that components still use Svelte 4 syntax in legacy mode; verify `openspec validate svelte-5-toolchain --strict` passes
- [x] 4.2 Open a GitHub issue for the runes migration (`$props`/`$state`/`$derived`, callback props instead of `createEventDispatcher`, snippets instead of slots, replacing the `events` test option); verify the issue exists and is linked from the PR
  - Opened #79, linked from PR #80.

## 5. Integration

- [x] 5.1 Run `npm run test:e2e:mock` and verify all tests pass, recording any flaky failure and its rerun result here
  - 115 passed, 1 failed: `/get-in-touch has no axe violations` reported `color-contrast` on `.footer-link--version` once; it passed 3/3 on rerun (same intermittent axe kind as the known `/guide` flake).
- [x] 5.2 Open the PR against `development` and verify its CI checks pass (the `bmxkalender` Netlify site builds no pull requests, so the Netlify build is checked on the `development` deploy after merging; see Workflow follow-up)
  - PR #80: Test, E2E (mocked Supabase), Playwright against local Supabase, CodeQL and Analyze all passed on 91439b4; later commits change only these OpenSpec docs, and the merge waits for their re-run to pass.

## Workflow follow-up

- Archive the change in the same PR before merging (`/opsx:archive`). The change sets `skip_specs: true`, so archiving only moves it to `openspec/changes/archive/`; there is no spec sync.
- After merging, confirm the next `development` deploy on the `bmxkalender` Netlify site is `ready`.
