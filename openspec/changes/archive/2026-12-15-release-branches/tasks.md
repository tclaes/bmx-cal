## 0. Decisions

- [x] 0.1 Tom answers the open questions; proposal, design and spec updated to match

## 1. Release check

- [x] 1.1 `scripts/release-check.mjs`: accept `release/<x.y.z>` and `hotfix/<name>`, reject `development` with a message to cut a release branch
- [x] 1.2 Require the release branch's version to equal `version` in `release.json`
- [x] 1.3 Update the unit tests of the release check

## 2. Workflows

- [x] 2.1 `release-tag.yml`: tag `v<x.y.z>` and create a GitHub Release on push to `master`
- [x] 2.2 `e2e.yml`: also run on PRs into `release/**`

## 3. Docs

- [x] 3.1 `docs/releases.md`: release branches, hotfix, branch rules
- [x] 3.2 `docs/contribute.md`, `docs/test-env.md` and `AGENTS.md`
- [x] 3.3 `docs/deploy.md`: production deploys automatically from `master`

## 4. Archive

- [x] 4.1 Archive this change and sync `openspec/specs/release-process/spec.md`

After merge (outside this PR): apply the two ruleset changes in "GitHub settings" in `design.md`, cut `release/1.3.0` and open its release PR.
