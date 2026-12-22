# Proposal

## Why

People only see the next races when they open bmxkalender.be. Many riders and parents follow BMX on Instagram, where BMX Kalender has no presence. A profile that announces the coming races by itself reaches them there, without weekly work for the admin.

## What Changes

- BMX Kalender gets its own Instagram profile (a free professional account, created by Tom).
- Once a week, a post announces the public races of the coming race weekend: one card image and a caption. A week without a race gets no post.
- The day before, the admin gets a preview by email. The post then goes out by itself, unless the admin stops it.
- New edge function `instagram-post`, two `pg_cron` jobs, a table `instagram_posts` (what was prepared and posted), a table `instagram_credentials` (the access token) and a public storage bucket `instagram` for the card images.
- The access token renews itself, and the admin gets an email when a renewal, a preview or a post fails.
- Everything is behind a new feature flag `instagram_posts`, off by default. While it is off, previews are still sent but nothing is posted.

The answers still open are listed under "Open Questions" in `design.md`. Until they are answered, this proposal describes the recommended option.

## Capabilities

### New Capabilities

- `instagram-posts`: which races a post announces, when it goes out, what it looks like, how the admin can stop it, and what happens when it fails.

### Modified Capabilities

None.

## Non-goals

- No posts to a Facebook group or Page, and no post about a new release. That is a separate change.
- No reels, stories, comments, direct messages or statistics.
- No posts on behalf of clubs or users, so no Instagram sign-in in the app.
- No admin screen for posts. Email, the feature flag and one database column are enough to start with.
- No race results.

## Impact

- **Accounts (Tom):** an Instagram professional account and a Meta developer app.
- **Backend:** one edge function, one or two migrations, the first storage bucket of this project. No frontend change.
- **Secrets:** an Instagram access token, stored in the database where only the service role can read it.
