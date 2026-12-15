# Proposal

## Why

Today a release is a pull request from `development` straight into `master`. While that PR is open, every feature merged into `development` lands in the release too, so there is no moment where a release is frozen and can be tested on its own. A release branch per version fixes the scope of a release, lets stabilisation fixes go in without blocking new work on `development`, and gives each release a clear name in the history.

## What Changes

- A release is cut as a branch `release/<x.y.z>` from `development`. That branch is the only way a release reaches `master`; `hotfix/<name>` stays the way for urgent fixes.
- The `Release check` workflow (`scripts/release-check.mjs`) accepts `release/*` and `hotfix/*` as sources for pull requests into `master`, and no longer accepts `development`. A release branch must carry the version in its name.
- The version bump and release notes go through a `chore/release-<version>` PR into the release branch instead of into `development`.
- Fixes found while testing a release go into the release branch through PRs, and `master` is merged back into `development` after the release merges.
- `release/*` branches get a ruleset: PRs with `Test` and `E2E (mocked Supabase)` required, no force push, no deletion. Release branches are kept after the release.
- "Require linear history" is dropped on `development`, so back-merges can use a merge commit.
- A merge into `master` creates a `v<x.y.z>` tag and a GitHub Release (`.github/workflows/release-tag.yml`).
- `docs/deploy.md` describes production as deployed automatically from `master`; no manual bolt.new publish.
- `docs/releases.md`, `docs/contribute.md` and `AGENTS.md` describe the new flow.
- The first release on this flow is `release/1.3.0` (`development` already carries the 1.3.0 bump and notes; `master` is on 1.2.1).

## Capabilities

### Modified Capabilities

- `release-process`: master accepts release branches instead of `development`; release branches and back-merges are described.

## Impact

- `scripts/release-check.mjs` and its unit tests, `.github/workflows/release-check.yml`
- New `.github/workflows/release-tag.yml`; `.github/workflows/e2e.yml` also runs on PRs into `release/**`
- GitHub settings: a new ruleset for `release/**`, and "Require linear history" off in the `Default` ruleset on `development`
- `docs/releases.md`, `docs/contribute.md`, `docs/deploy.md`, `docs/test-env.md`, `AGENTS.md`

## Out of scope

- The Netlify site configuration itself (production branch `master`), which lives in Netlify.
