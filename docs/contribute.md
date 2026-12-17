## Contributing

To run the app locally, follow the [README quick start](../README.md#run-it-locally).

When adding new features:

1. Follow the smart/dumb component pattern - feature pages in `src/features/`, reusable UI in `src/libs/ui/`
2. Place business logic in `src/libs/core/services/`, utilities in `src/shared/utils/`
3. Run `npm run sheriff` to verify module boundaries
4. Run `npm run check` to verify types
5. Run `npm run stylelint` to verify styles
6. Run `npm test` to verify tests pass
7. Keep files focused and under 300 lines when possible
8. Make small, focused commits with descriptive messages

### Spacing tokens

Every `margin*`, `padding*`, `gap`, `row-gap` and `column-gap` value (and the legacy `grid-*gap` aliases) uses the `--spacing-*` tokens from `src/styles/variables.css` (`--spacing-xxs` 2px up to `--spacing-3xl` 64px), or a `calc()` of them. `0`, `auto`, `inherit` and percentages are fine, and so is a `calc()` that mixes spacing tokens with other design tokens. Snap an off-scale value to the nearest token instead of adding a new one. `npm run stylelint` fails on any `px`, `rem` or `em` literal in these properties. When a literal really is needed (for example the visually-hidden `margin: -1px`), put `/* stylelint-disable-next-line declaration-property-value-disallowed-list -- <reason> */` above it.

### Property order

Declarations inside a rule are sorted alphabetically (`stylelint-config-alphabetical-order`): custom properties (`--foo`) first, then the other declarations A to Z, then nested rules and at-rules. Shorthands stay before their longhands, and a repeated property used as a fallback keeps its order. `npm run stylelint` fails on an out-of-order declaration and `npm run stylelint:fix` sorts them for you. Selectors and rule blocks keep their hand-written order, because that order affects the cascade. The one-off reorder commit is listed in `.git-blame-ignore-revs`; run `git config blame.ignoreRevsFile .git-blame-ignore-revs` once so `git blame` skips it (GitHub's blame view does this automatically).

## Colors

Colors have two layers. `src/styles/palette.css` is the palette: `--palette-*` primitives named after the color (`--palette-cyan-500`), each raw hex value once. It is the only file allowed to contain raw color values. `src/styles/colors.css` defines the role-based tokens and builds them only from the palette (`var(--palette-*)`, `color-mix()` for alpha). Components, other stylesheets and non-test `.ts` files use `var(--color-*)` (or the `--race-*`, `--badge-*`, `--hero-*` groups). Allowed keywords: `transparent`, `currentColor`, `inherit`, `none`. For a translucent variant use `color-mix(in srgb, var(--color-primary) 10%, transparent)`. Never use `--palette-*` outside `colors.css`. If no token fits, add a semantic token to `colors.css` (and a primitive to `palette.css` for a new color) instead of writing a literal.

`npm run stylelint` fails on hex colors, `rgb()/hsl()`-style functions and named colors outside `palette.css`; `src/tests/no-color-literals.scan.test.ts` covers TypeScript and the palette rules.

## End-to-end tests

There are two Playwright suites:

- **Full-stack** (`e2e/*.spec.ts`, `playwright.config.ts`): runs against the local Supabase test environment (see `docs/test-env.md`). Run with `npm run test:e2e`.
- **Mocked** (`e2e/specs/`, `playwright.mock.config.ts`): runs against the Vite dev server with a **mocked Supabase** (`e2e/fixtures/mock-supabase.ts`), so no `.env`, Docker or network is needed.

```bash
npm run test:e2e:mock      # headless
npm run test:e2e:mock:ui   # interactive UI mode
npx playwright install chromium   # first run only
```

The notes below apply to the mocked suite.

- Use `test` from `e2e/fixtures/test.ts` and call `await backend({ tables, user })` before `page.goto()`.
- `tables` supplies response data (RPCs as `rpc:<fn>`; an RPC that returns a single value, such as a string, goes in `rpcValues` by function name); unlisted tables and RPCs return `[]`. Only requests to endpoints the mock does not handle at all (e.g. a new auth or functions path) fail the test, so extend `mock-supabase.ts` for those. A test that never calls `backend()` also fails.
- Writes mutate a per-test copy of `tables`: inserts, `PATCH` and `DELETE` (with `id=eq.` / `in.(…)` filters) are visible to later reads, and `mock.writes` records `method`, `table`, `body` and the raw `query`.
- Name a spec `*.mobile.spec.ts` to run it in the 375px `mobile` project instead of desktop Chromium; keep those to smoke checks. `e2e/specs/a11y.spec.ts` runs axe (WCAG A/AA) on public pages: add new public routes to `e2e/fixtures/pages.ts` so they get heading, axe and overflow checks.
- `failingFunctions: ['send-contact-email']` makes an edge function answer 500, to test failure paths.
- Auth is mocked too. Pass `accounts` to seed users who can sign in; registration needs no setup (`backend()` alone is enough) and adds the new user to the mock. Assert on `mock.calls` (auth and edge-function requests, except the `GET /auth/v1/user` session lookup, which is not logged) or `mock.writes` (PostgREST writes).
- Sign in as a role by passing `user` (`role: 'admin'`, or `managedTeams` for a team manager).
- Prefer `getByRole` / `getByLabel`; use `data-testid` only when there is no accessible handle.

## Branches and pull requests

Work flows **issue → branch → PR into `development` → `release/<x.y.z>` branch → release PR → `master`**.

- `development` is the default branch. Branch from it and open every feature or fix PR against it: `gh pr create --base development`. Feature PRs are squash-merged.
- A release is cut as a branch `release/<x.y.z>` from `development`. Fixes for that release go in through PRs into the release branch (`--base release/<x.y.z>`), squash-merged. Release branches are kept after the release.
- `master` is production: every merge into it deploys automatically (see `docs/deploy.md`) and is tagged `v<x.y.z>`. It only accepts PRs from `release/<x.y.z>` (a release) or from `hotfix/<name>` (an urgent fix), and each one must raise the version; a release branch must carry the version in its name. The `Release check` workflow (`.github/workflows/release-check.yml`, `scripts/release-check.mjs`) enforces this, and `master` cannot merge without it. A PR from `development` straight into `master` fails.
- Release, hotfix and back-merge (`master` → `development`) PRs use a **merge commit**, not a squash, so `development` and `master` keep the same history. See "Release branches" and "Hotfix" in `docs/releases.md`.
- `development`, `master` and `release/**` are protected: changes go through a PR, and `Test` and `E2E (mocked Supabase)` must pass.

## OpenSpec changes

Archive an OpenSpec change in the same pull request that implements it, before the PR merges. Do not leave it for a follow-up PR.

- Archive once the implementation is done and all tasks in `tasks.md` are checked, ideally after review has settled. Run `/opsx:archive <change>`: it moves the change to `openspec/changes/archive/YYYY-MM-DD-<change>/`. When the change has delta specs, choose to sync them, then check that `openspec/specs/<capability>/spec.md` contains the change's requirements. A change without delta specs (`skip_specs: true`) only moves.
- This way master's specs always describe master's code, and no finished changes pile up in `openspec/changes/`.
- Commits after the archive are fine (review fixes, docs). If one changes behaviour, update the main spec in `openspec/specs/` and the archived change's files to match. Do not move the change back.

## Ignored artifacts

`vite.config.ts.timestamp-*.mjs` files are Vite temp files from crashed runs and can be deleted.

## CI

Every pull request must pass these gates: `npm run check`, `npm run sheriff`, `npm run stylelint`, the unit tests (all of them, or only the affected ones on pull requests into `development`, see below) and `npm run build`. CI installs with `npm ci` and uses the Node version in `.nvmrc` (currently 24).

The `Test` job always runs the type check, both linters and the build over the whole project. How many tests run depends on where the change goes:

- **Pull requests into `development`** run only the unit tests the change affects (`npm run test:affected -- <base>`, which runs `vitest run --passWithNoTests --changed`, so it passes when no test is affected), plus every `*.scan.test.ts` (`npm run test:scan`). Vitest finds affected tests through imports, and reruns the whole suite when `package.json`, `vite.config.ts`, the test setup file or `.env` files change. Both E2E suites are skipped when the change touches only docs: markdown, `docs/`, `openspec/`, `.claude/` or `LICENSE` (`scripts/ci-app-changed.mjs`). A skipped job counts as passed for the required checks.
- **Pushes to `development` and `master`** run the full unit suite and the mocked E2E suite. **Pull requests into `master` and manual runs** run the full unit suite and both E2E suites, so anything the affected-only run misses shows up before a release. The E2E suite against local Supabase (`e2e.yml`) runs only on pull requests and manual runs, not on push.

A unit test that reads files from disk (`readFileSync`, `readdirSync`, …) instead of importing them has no import link to those files, so `--changed` cannot tell when it is affected. Name it `*.scan.test.ts` so it always runs; `src/tests/scan-tests-named.scan.test.ts` fails otherwise.

The `Lighthouse (mobile)` job builds the app with dummy Supabase values and runs Lighthouse CI (`npm run lighthouse`, settings in `lighthouserc.json`) on `/`: mobile preset, three runs, and it fails when the median performance score is below 90. The score covers the app shell and bundle, not real data latency, so it runs higher than a real deploy. The reports are uploaded as the `lighthouse-reports` artifact. It is skipped under the same rule as the E2E suites. `@lhci/cli` runs through a pinned `npx` version rather than a dev dependency, because its dependency tree carries an old `glob` with an open advisory. To run it locally, build first (`npm run build`, with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set) and then run `npm run lighthouse`.

CI runs on push only for `development` and `master`; a feature branch gets CI by opening its pull request.
