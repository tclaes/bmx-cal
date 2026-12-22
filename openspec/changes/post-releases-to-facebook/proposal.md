# Proposal

## Why

Each release gets a news article on bmxkalender.be/news, but only people who open the app see it. The bmx148 Facebook Page reaches riders and parents who do not. Posting there by hand is easily forgotten.

## What Changes

- After a release's news article is live, a GitHub workflow prepares a post for the bmx148 Facebook Page from that article.
- Tom sees the exact text and approves it. Only then is it published. Without approval nothing is posted.
- The post is in Dutch and French, lists the article's highlights and links to the article.
- An article that was already posted is not posted again.
- When posting fails, the workflow fails and the prepared text stays available to paste by hand.
- `docs/releases.md` gets the step, and a new `docs/facebook.md` explains the setup and the token.

The answers still open are listed under "Open Questions" in `design.md`. Until they are answered, this proposal describes the recommended option.

## Capabilities

### New Capabilities

- `facebook-release-post`: when a release is announced on the Facebook Page, what the post says, who approves it, and what happens when it fails.

### Modified Capabilities

None. The rules for the news article in `release-process` stay as they are.

## Non-goals

- No posts to Facebook groups. Meta offers no API for that any more.
- No Instagram posts and no race announcements. Those are the separate change `post-races-to-instagram`.
- No posts for a release without a news article, such as a hotfix.
- No comments, replies, ads or statistics.
- No admin screen in the app.

## Impact

- **Accounts (Tom):** a Meta developer app and a Page access token for bmx148.
- **Repository:** one workflow, one script with unit tests, and a GitHub environment with one secret. No change to the app, the database or the edge functions.
- **Release process:** one extra step after the news article is applied.
