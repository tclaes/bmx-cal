# release-process Specification

## Purpose
Defines how changes travel from a feature branch to production: which branch pull requests target, what a release to `master` requires, and how urgent fixes reach production.

## Requirements

### Requirement: Feature work targets development
Feature and fix pull requests SHALL target the `development` branch, and `development` SHALL be the repository's default branch.

#### Scenario: Opening a feature PR
- **WHEN** a contributor opens a pull request from a feature or fix branch without choosing a base
- **THEN** its base is `development`

#### Scenario: Checks on development
- **WHEN** a pull request into `development` is opened or updated
- **THEN** the CI checks and both end-to-end suites run on it, and it cannot merge while a required CI check fails

### Requirement: Master accepts only releases and hotfixes
A pull request into `master` SHALL come from a branch named `release/<x.y.z>` or `hotfix/<name>` in this repository.

#### Scenario: Release PR
- **WHEN** a pull request into `master` comes from `release/1.3.0`
- **THEN** the source-branch part of the release check passes

#### Scenario: Hotfix PR
- **WHEN** a pull request into `master` comes from `hotfix/fix-login`
- **THEN** the source-branch part of the release check passes

#### Scenario: Development aimed at master
- **WHEN** a pull request into `master` comes from `development`
- **THEN** the release check fails and its message says to cut a `release/<x.y.z>` branch

#### Scenario: Feature PR aimed at master
- **WHEN** a pull request into `master` comes from any other branch
- **THEN** the release check fails and its message says to target `development`

### Requirement: A release raises the version
A pull request into `master` SHALL raise `version` in `src/config/release.json` above the version on `master`, and SHALL NOT merge until it does.

#### Scenario: Version unchanged or lowered
- **WHEN** a release or hotfix PR keeps the version on `master`, or lowers it
- **THEN** the release check fails and names both versions

#### Scenario: Version raised
- **WHEN** a release or hotfix PR raises the version by a patch, minor or major step
- **THEN** the version part of the release check passes

#### Scenario: Merge blocked until the check passes
- **WHEN** the release check fails on a pull request into `master`
- **THEN** the pull request cannot be merged

### Requirement: Hotfixes return to development
After a hotfix is merged into `master`, the same changes SHALL be merged into `development`, so the next release does not undo the fix or its version.

#### Scenario: Next release after a hotfix
- **WHEN** a hotfix raised `master` to `1.1.1` and was merged back into `development`
- **THEN** the next release PR starts from `1.1.1` and must raise it further

### Requirement: A release branch names its version
A release branch SHALL be cut from `development` and named `release/<x.y.z>`, where `x.y.z` equals `version` in `src/config/release.json` on that branch.

#### Scenario: Name and version match
- **WHEN** a pull request into `master` comes from `release/1.3.0` and `release.json` has version `1.3.0`
- **THEN** the branch-name part of the release check passes

#### Scenario: Name and version differ
- **WHEN** a pull request into `master` comes from `release/1.3.0` and `release.json` has version `1.3.1`
- **THEN** the release check fails and names both versions

### Requirement: Releases return to development
After a release branch is merged into `master`, `master` SHALL be merged into `development` with a merge commit, so fixes made on the release branch and the released version are not lost.

#### Scenario: Fix made on the release branch
- **WHEN** a fix was merged into `release/1.3.0` and the release merged into `master`
- **THEN** the back-merge brings that fix into `development`

### Requirement: Release branches are protected and kept
A `release/<x.y.z>` branch SHALL accept changes only through pull requests that pass `Test` and `E2E (mocked Supabase)`, SHALL NOT be force-pushed or deleted, and SHALL be kept after its release.

#### Scenario: Fix during a release
- **WHEN** a bug is found while testing `release/1.3.0`
- **THEN** the fix goes in through a pull request into `release/1.3.0`, and the checks run on it

#### Scenario: After the release
- **WHEN** `release/1.3.0` has been merged into `master` and back into `development`
- **THEN** the branch stays on GitHub

### Requirement: Releases are tagged
Every push to `master` SHALL create a tag `v<x.y.z>` and a GitHub Release for the version in `src/config/release.json`, unless that tag already exists.

#### Scenario: Release merged
- **WHEN** `release/1.3.0` is merged into `master`
- **THEN** tag `v1.3.0` points at the merge commit and a GitHub Release `1.3.0` shows the English notes

#### Scenario: Version already tagged
- **WHEN** something is pushed to `master` whose version already has a tag
- **THEN** no tag or release is created and the workflow passes

### Requirement: Merging into master deploys production
A merge into `master` SHALL deploy production automatically, with no manual publish step.

#### Scenario: Release merged
- **WHEN** a release or hotfix PR is merged into `master`
- **THEN** production at bmxkalender.be is built from that commit and published

### Requirement: Releases are announced with a news article
A release with new features SHALL be announced with one news article in nl, fr and en that describes its most valuable new features for visitors. The article SHALL be published only once the release is live. The app SHALL NOT show release notes in a popup or other notice after an update.

#### Scenario: Feature release goes live
- **WHEN** release 1.4.0 with new features is live in production
- **THEN** a news article about 1.4.0 is published on `/news` in nl, fr and en

#### Scenario: User updates the app
- **WHEN** a user updates from 1.3.0 to 1.4.0
- **THEN** no release notes popup is shown

#### Scenario: Fix without new features
- **WHEN** a hotfix only fixes a bug
- **THEN** it needs no article of its own
