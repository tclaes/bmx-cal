# Bmx Calendar App

## Tech Stack

- **Svelte 5** - Reactive UI framework (runes mode only: `$props`, `$state`, `$derived`, `$effect`, callback props, snippets)
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Supabase** - PostgreSQL database, Auth, Edge Functions, and storage
- **SvelteKit** - Routing and build (`@sveltejs/adapter-static`, SPA mode: `ssr = false`, `200.html` fallback)
- **Sheriff** - Module boundary enforcement
- **PapaParse** - CSV parsing
- **SheetJS** - Excel parsing
- **Vitest** - Unit testing

## Architecture

references `docs/architecture.md`

## Features

references `docs/features.md`

## Edge functions

references `docs/edge-functions.md`

## Database

references `docs/db.md`

## Environments

references `docs/env.md`

## Cron Jobs

references `docs/cron.md`

## File imports

references `docs/file-import.md`

## Coding styles

references `docs/coding-styles.md`

## Contribute

references `docs/contribute.md`

## Branches and pull requests

Feature and fix pull requests target `development` (`gh pr create --base development`), the default branch. Only release PRs (from `release/<x.y.z>`, cut from `development`) and hotfix PRs (from `hotfix/<name>`) target `master`, and they must bump the version. Fixes for an open release target its release branch. See "Branches and pull requests" in `docs/contribute.md` and "Release branches" in `docs/releases.md`.

## Before you open a PR

Run through this list before every pull request (the PR template repeats it):

1. Before writing or changing HTML, CSS or client-side JS/TS (also inside `.svelte` files), run `/modern-web-guidance` and follow it. Styles are scoped per Svelte component; no BEM, no Tailwind.
2. Run the gates: `npm run check`, `npm run sheriff`, `npm run stylelint`, the unit tests (`npm test`, or `npm run test:affected -- origin/development` plus `npm run test:scan`) and `npm run build`.
3. Run `/simplify` on the change, keep only the simplifications that keep behaviour the same, then re-run the gates. Say in the PR body that it was run.
4. Run the repo's `/code-review-and-quality` skill (not the built-in `/code-review`), fix every Critical and required finding (or record why one is deferred), and say in the PR body that it was run.
5. Archive the OpenSpec change (`/opsx:archive`) in the same PR, if there is one.
6. Open a normal (not draft) PR into `development` (release, hotfix and release-fix PRs: see "Branches and pull requests" above).

See `docs/coding-styles.md` and `docs/contribute.md` for the details.

## OpenSpec

Archive each OpenSpec change (`/opsx:archive`, syncing its delta specs) in the PR that implements it, once the implementation is done and before merging, never in a follow-up PR. Later review fixes may follow the archive; keep the main spec in sync. See "OpenSpec changes" in `docs/contribute.md`.

## Local test environment

references `docs/test-env.md`

## Releases and app updates

references `docs/releases.md`

## Frontend hosting and deploys

references `docs/deploy.md`
