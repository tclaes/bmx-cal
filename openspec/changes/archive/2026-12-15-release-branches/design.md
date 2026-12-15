# Design

## Current state

- `master` is protected: required checks `Test`, `E2E (mocked Supabase)` and `Release check`. The source-branch rule is not a GitHub ruleset; it lives in `scripts/release-check.mjs`, which accepts `development` and `hotfix/*` and requires a higher `version` in `src/config/release.json`.
- `development` (default branch) is covered by the `Default` ruleset: PRs required, no force push or deletion, **linear history required**.
- Release, hotfix and back-merge PRs are supposed to use a merge commit. Because `development` requires linear history, the 1.2.0 back-merge needed a separate sync PR (#141).
- Releases are not tagged; there are no GitHub Releases.

## Proposed flow

```
development ──●──●──●──●──●──────────●── (new work continues)
               \                   /
release/1.3.0   ●──fix──fix──●    / back-merge (master → development)
                              \  /
master ────────────────────────●── v1.3.0
```

1. Cut `release/1.3.0` from `development`.
2. Bump the version and write the notes on the release branch (if not already done on `development`).
3. Open the release PR `release/1.3.0` → `master`. `Release check`, `Test` and both E2E suites run on it.
4. Fixes found while testing go in through PRs into `release/1.3.0`.
5. Merge into `master` with a merge commit. Tag `v1.3.0`.
6. Merge `master` back into `development` so the version and the release fixes are not lost. Delete the release branch.

Hotfixes keep their current flow (`hotfix/<name>` from `master`, then back-merge).

## Release check changes

- Allowed sources become `release/<x.y.z>` and `hotfix/<name>`, from this repository only (the fork check stays).
- For `release/<x.y.z>`, the version in the branch name must equal `version` in `release.json`, so a branch cannot release a different version than its name says.
- The error message for any other branch tells the contributor to target `development`, or to cut a release branch.

## Decisions (answered by Tom, 2026-12-15)

1. **Branch name and first version:** `release/<x.y.z>`; the first is `release/1.3.0`, cut from `development` now (`development` already carries the 1.3.0 bump and notes).
2. **`development` straight into `master`:** no longer allowed. Only `release/*` and `hotfix/*`.
3. **Protecting `release/*`:** PRs required with `Test` and `E2E (mocked Supabase)`, no force push, no deletion. `e2e.yml` also runs on PRs into `release/**`.
4. **Version bump:** through a `chore/release-<x.y.z>` PR into the release branch, not into `development`. It reaches `development` with the back-merge.
5. **Back-merge:** "require linear history" is dropped from the `Default` ruleset on `development`; `master` is merged back with a merge-commit PR.
6. **Tags:** a `Release tag` workflow tags `v<x.y.z>` and creates a GitHub Release with the English notes on every push to `master`, skipping versions already tagged.
7. **Deploy:** production deploys automatically when a release merges into `master` (Netlify, production branch `master`). `docs/deploy.md` says so; the release steps point to it.
8. **Release branch lifetime:** release branches are kept after the release, next to their tag. The ruleset blocks deleting them.

## GitHub settings

Rulesets cannot be changed from CI or from this PR; they are set in the repository settings:

- New ruleset `Release branches`: target `release/**`; rules: restrict deletions, block force pushes, require a pull request (0 approvals, merge or squash), require status checks `Test` and `E2E (mocked Supabase)`; bypass: repository admin.
- Ruleset `Default` (`development`): turn off "Require linear history".
