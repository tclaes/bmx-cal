# Spec Delta

## Purpose

Announces a release on the bmx148 Facebook Page, based on the release's news article and only after a person approved the text.

## ADDED Requirements

### Requirement: Release posts are based on a live news article
A release post SHALL be prepared only from a news article that is published on `/news`.

#### Scenario: Article is live
- **WHEN** the post is started for the slug of a published article
- **THEN** a post is prepared from that article

#### Scenario: Article is missing or unpublished
- **WHEN** the post is started for a slug that has no published article
- **THEN** the run fails, names the slug, and nothing is posted

#### Scenario: Release without an article
- **WHEN** a hotfix without a news article goes live
- **THEN** no Facebook post is prepared

### Requirement: A person approves the exact text
The complete text and link SHALL be shown before publishing, and the post SHALL be published only after the approver accepts it. What is published SHALL be identical to what was shown.

#### Scenario: Approved
- **WHEN** the approver accepts the prepared post
- **THEN** exactly the text and link that were shown are published on the Page

#### Scenario: Rejected or not answered
- **WHEN** the approver rejects the prepared post or never responds
- **THEN** nothing is posted

#### Scenario: Article edited while waiting
- **WHEN** the article changes between the preparation and the approval
- **THEN** the approved text is published, not the changed article

### Requirement: Post content
The post SHALL contain, in Dutch and then in French, the article's title, its highlights and the address of the article in that language. It SHALL contain only text from the article and fixed labels.

#### Scenario: Article with highlights
- **WHEN** the article lists features that each start with a bold lead
- **THEN** the post lists those leads without Markdown characters

#### Scenario: Article without highlights
- **WHEN** the article has no bold leads
- **THEN** the post shows the article's excerpt instead

#### Scenario: Missing translation
- **WHEN** the article has no Dutch or no French translation
- **THEN** the run fails, names the missing language, and nothing is posted

### Requirement: An article is posted at most once
An article that is already announced on the Page SHALL NOT be posted again. When this cannot be checked, nothing SHALL be posted.

#### Scenario: Second run
- **WHEN** an approved run finds a post on the Page with the address of the same article
- **THEN** it posts nothing and reports the existing post

#### Scenario: Check fails
- **WHEN** the posts on the Page cannot be read
- **THEN** the run fails and nothing is posted

### Requirement: Failures are visible and recoverable
A failed post SHALL make the run fail with Facebook's error, and the prepared text SHALL stay available to post by hand. The request that publishes SHALL NOT be repeated automatically. A failure SHALL NOT affect the release.

#### Scenario: Token no longer valid
- **WHEN** Facebook refuses the access token
- **THEN** the run fails with Facebook's error, and the prepared text can still be copied from the run

#### Scenario: No answer from Facebook
- **WHEN** the publishing request times out
- **THEN** the run fails without a second attempt and says to check the Page first

### Requirement: The access token stays secret
The Page access token SHALL be available only to an approved publishing run from `master`, and SHALL NOT appear in logs, summaries or addresses.

#### Scenario: Preparing a post
- **WHEN** a post is prepared but not yet approved
- **THEN** the run has no access to the token

#### Scenario: Run from another branch
- **WHEN** the workflow is started from a branch other than `master`
- **THEN** it cannot read the token and posts nothing
