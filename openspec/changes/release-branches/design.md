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

## Open questions for Tom

Each has a recommendation; answering "defaults" accepts them all.

1. **Branch name and first version.** `release/<x.y.z>`, starting with `release/1.3.0` cut from `development` now? *Recommended: yes.*
2. **Drop `development` as a direct source for `master`?** Or keep it allowed next to `release/*` for a while? *Recommended: drop it, so every release goes through a release branch.*
3. **Protect `release/*`.** A ruleset that blocks force pushes and deletion, and requires PRs (with `Test` and `E2E (mocked Supabase)`) into release branches? Or allow direct pushes for small fixes? *Recommended: block force push and deletion, require PRs. Deletion after the release would then be done by an admin (bypass) or the rule left out for deletion.*
4. **Where the version bump happens.** As the first commit on the release branch, or keep the `chore/release-<version>` PR into `development` before cutting? *Recommended: on the release branch, which removes a PR per release.*
5. **Back-merge and linear history.** The `Default` ruleset requires linear history on `development`, which blocks a merge-commit PR from `master`. Options: (a) drop "require linear history" on `development` and back-merge with a merge commit; (b) keep it and squash a sync PR each time, which makes the histories diverge. *Recommended: (a).*
6. **Tags and GitHub Releases.** Add a workflow that tags `v<x.y.z>` and creates a GitHub Release (English notes from `release.json`) on every merge into `master`? *Recommended: yes.*
7. **Deploy.** Production is still published by hand from bolt.new. Should the release docs say "publish from bolt after the release PR merges" until the Netlify move, or leave deploy out of the flow? *Recommended: one line in the release steps, pointing to `docs/deploy.md`.*
8. **Release branch lifetime.** Delete the release branch after the back-merge, or keep it for reference? *Recommended: delete it; the tag marks the release.*
