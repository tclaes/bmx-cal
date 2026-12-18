## ADDED Requirements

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
