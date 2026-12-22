# Tasks

## 1. Prove the risky parts first

- [ ] 1.1 Spike: render one 1080 × 1350 JPEG card in an edge function and measure CPU time and memory; if it does not fit, use the GitHub Action from the design and update `design.md`
- [ ] 1.2 Tom: switch the Instagram account `bmxkalender` (created 2026-12-22, still a private teen account until its birth date is corrected) to a professional account, create the Meta developer app (or reuse the one of the Facebook release post, if Meta allows both in one app), and generate the token
- [ ] 1.3 Post one test image by hand through the API and check from a signed-out browser that it is visible; note whether the app had to be "Live"
- [ ] 1.4 Draw the card for three, five and more than five entries, in the look of the samples in `design/`, and have Tom approve them

## 2. Database

- [ ] 2.1 Migration: `instagram_posts` and `instagram_credentials` (row level security on, no policies, no rights for `anon` and `authenticated`), feature flag `instagram_posts` off, cron token
- [ ] 2.2 Migration: public storage bucket `instagram`, written only by the service role
- [ ] 2.3 Migration: the two `pg_cron` jobs

## 3. Edge function `instagram-post`

- [ ] 3.1 Selecting and combining the races of a period, as a pure function with unit tests (several days, wrong end date, no location, team event, cancelled)
- [ ] 3.2 Caption and alt text in Dutch and French, with tests for the limits (2,200 and 1,000 characters)
- [ ] 3.3 Card rendering, with a test that its colours match `palette.css`
- [ ] 3.4 Preview step: renew the token, render, store, email
- [ ] 3.5 Post step: flag, skip, current data, claim the row, container, publish
- [ ] 3.6 Failure emails, and tests with a fake Instagram: refused image, timeout on publish, second run, expired token
- [ ] 3.7 Access: scheduler or admin only; add the function to `scripts/smoke-edge-functions.mjs`

## 4. Docs and rollout

- [ ] 4.1 Update `docs/edge-functions.md`, `docs/cron.md`, `docs/cron-jobs.md` (skip a week, try again, new token) and `docs/db.md`
- [ ] 4.2 Archive this change in the implementing PR and sync the specs
- [ ] 4.3 After the release: deploy, store the token, check two previews, switch the flag on (Tom)
