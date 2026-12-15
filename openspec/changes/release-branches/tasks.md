## 0. Decisions

- [ ] 0.1 Tom answers the open questions in `design.md`; update proposal, design and spec to match

## 1. Release check

- [ ] 1.1 `scripts/release-check.mjs`: accept `release/<x.y.z>` and `hotfix/<name>`, drop `development` (per question 2)
- [ ] 1.2 Require the release branch's version to equal `version` in `release.json`
- [ ] 1.3 Update the unit tests of the release check

## 2. GitHub settings

- [ ] 2.1 Ruleset for `release/*` (per question 3)
- [ ] 2.2 `Default` ruleset on `development`: linear history (per question 5)
- [ ] 2.3 Tag and GitHub Release workflow (per question 6)

## 3. Docs

- [ ] 3.1 `docs/releases.md`: Release PR and Hotfix sections for the new flow
- [ ] 3.2 `docs/contribute.md` and `AGENTS.md`: branches and pull requests
- [ ] 3.3 `docs/deploy.md`: release order still holds with release branches (per question 7)

## 4. First release

- [ ] 4.1 Cut `release/1.3.0` from `development` and open the release PR into `master`
- [ ] 4.2 After merge: tag, back-merge `master` into `development`, delete the release branch

## 5. Archive

- [ ] 5.1 Archive this change and sync `openspec/specs/release-process/spec.md`
