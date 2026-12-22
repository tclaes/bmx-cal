## Edge Functions

All edge functions are in `supabase/functions/` and deployed via the Supabase MCP `deploy_edge_function` tool or `supabase functions deploy`. Each function answers CORS preflight requests and includes CORS headers on all responses.

Functions run on Supabase, not in the frontend build: a deploy takes effect for real users immediately, independent of publishing the frontend. Deploy only code that is merged to `master`, which happens when a release or hotfix PR merges (merges into `development` are not deployed).

### Functions and who may call them

`verify_jwt` is the setting in `supabase/config.toml`. The anon key satisfies `verify_jwt = true`, so every protected function also identifies the caller itself.

| Function | Purpose | `verify_jwt` | Allowed callers | Failure for a rejected caller |
|----------|---------|--------------|-----------------|-------------------------------|
| `analyze-image` | Extracts event data from an uploaded image (Gemini) | true | Admin or team manager | 401 |
| `analyze-pdf` | Extracts event data from an uploaded PDF (Gemini) | true | Admin | 401 |
| `calendar-feed` | Public iCal feed of the race calendar (`GET`/`HEAD`) | false | Anyone (calendar apps send no credentials) | none: nothing to reject; 405 for methods other than `GET`, `HEAD` and `OPTIONS` |
| `personal-calendar-feed` | A user's private iCal feed of their selected races (`GET`/`HEAD`, `?token=`) | false | Anyone with the secret token (calendar apps send no credentials) | 404 for an unknown, reset or malformed token and while the flag is off; 405 for methods other than `GET`, `HEAD` and `OPTIONS` |
| `create-github-issue` | Creates a GitHub issue from a bug report | true | Admin | 401 without a session, 403 for a non-admin |
| `reopen-github-issue` | Reopens a GitHub issue linked to a bug report | true | Admin | 401 without a session, 403 for a non-admin |
| `get-github-issue-statuses` | Fetches status of GitHub issues linked to bug reports | true | Admin | 401 |
| `delete-account` | Deletes the caller's own account | true | Signed-in user (own account only) | 401 |
| `sync-jstiming` | Syncs event data from the JSTiming API | false | Scheduler (service-role key or cron token) or admin | 401 |
| `send-push-notifications` | Sends push notifications | false | Scheduler or admin; any signed-in user in test mode (own device) | 401 unknown caller, 403 non-admin outside test mode |
| `instagram-post` | Weekly Instagram post about the coming races: preview email and post | false | Scheduler (service-role key or cron token) or admin | 401 unknown caller, 403 non-admin |
| `send-contact-email` | Sends contact form submissions via email | false | Anyone (input validated, rate limited) | 400 invalid input, 429 too many requests |
| `send-password-reset` | Triggers a password reset email | false | Anyone (input validated, rate limited) | 400 invalid input, 429 too many requests |

Each Gemini attempt is aborted after 40 s and all attempts together get 110 s (`ATTEMPT_TIMEOUT_MS`, `TOTAL_BUDGET_MS`), so the function answers before Supabase's 150 s worker limit kills it with a bare 546. A timeout counts as a retryable failure and ends as the "temporarily unavailable" message. `analyze-image` rejects images over 8 MB (413); the browser shrinks photos to 2000 px before upload and logs size, event count and duration of each call.

`calendar-feed` serves `https://bmxkalender.be/calendar.ics` (a proxy, see [deploy.md](deploy.md)). It reads with the anon key and filters out team events, so it only ever publishes what an anonymous visitor can see. It holds the public events from 1 January of the previous year, answers 503 rather than an empty calendar when the query fails (an empty one would remove every race from subscribers' calendars) and may be cached for an hour. It reads the events in pages of 1000, so a long calendar is never cut off. The iCal text comes from `_shared/ical.ts`, which the app's file export uses too.

`personal-calendar-feed` serves `https://bmxkalender.be/feed/<token>/calendar.ics` (a proxy, see [deploy.md](deploy.md)): the races one signed-in user selected, so they can subscribe to their own calendar. Calendar apps cannot sign in, so the token in the address is the credential (43 characters, base64url of 32 random bytes, table `calendar_feed_tokens`). It also reads with the anon key: no service role key in a public endpoint. The token goes to two security definer functions, `personal_calendar_feed_locale` (the token's language, or null for an unknown token) and `personal_calendar_feed_events` (the owner's selected events, team events only while the owner is in the team), which return nothing for an unknown token. It answers the same 404 for an unknown or reset token and while the `personal_calendar_feed` flag is off or unreadable, so a response never says whether a token existed. Otherwise it behaves as `calendar-feed`: same period, paging, iCal builder and 503 instead of an empty calendar, but its added text (calendar name, description, cancelled prefix) follows the token's language (`personal-calendar-feed/texts.ts`) and it is sent with `Cache-Control: private, max-age=900` and `X-Robots-Tag: noindex`.

`instagram-post` has two jobs, `{"job": "preview"}` and `{"job": "post"}`, started by the cron jobs in [cron-jobs.md](cron-jobs.md), which also has the runbook. It covers the period from the first Friday after today up to the next Thursday; an optional `period_start` (a Friday) picks another week. The card is an SVG (`card.ts`) that `render.ts` turns into a JPEG with resvg (WebAssembly), about 0.3 s per card. The WebAssembly file comes from jsDelivr with a fixed version and is refused when its SHA-256 differs. The fonts are in `fonts.ts`, generated by `node scripts/build-instagram-fonts.mjs`. The colors in `card.ts` are copies of `palette.css` and `colors.css`; a test compares them. The email needs the `RESEND_API_KEY` secret, as `send-contact-email` does.

The Gemini model for `analyze-image` and `analyze-pdf` is set once in `supabase/functions/_shared/gemini.ts` (`GEMINI_MODEL`). Update it there when Google retires a model. Each model gets three attempts in total: calls that fail with 429, 500, 503 or a network error are tried again after 1 s and then 2 s. Any other failure of the primary model is returned at once. Once the primary model's attempts are used up, the fallback model `GEMINI_FALLBACK_MODEL` in the same file (`gemini-3.5-flash-lite`, on the free tier) gets the same three attempts. The optional `GEMINI_FALLBACK_MODEL` secret overrides that name without a code change. When everything fails, the user sees the error mapped from the primary model's last failure: 402, 429 and 503 show "AI analysis is temporarily unavailable", anything else (500, a network error) shows the generic "could not process this file" message. A wrong fallback name is harmless: its 404 only shows in the logs.

The scheduler authenticates with the service-role key or a per-function token stored in `cron_auth_tokens` (see [cron.md](cron.md)).

### Smoke test

`scripts/smoke-edge-functions.mjs` checks every function with requests that cannot cause side effects: a browser-style CORS preflight (origin, `POST`, `Content-Type` and `Authorization` must be allowed; every function except the two feeds), an unauthenticated call (expects 401) and, for `send-contact-email`, an empty payload (expects 400). `calendar-feed` is public and read-only: it gets one `GET`, which must return `text/calendar`. `personal-calendar-feed` gets a `GET` without a token, which must answer 404. `send-password-reset` is only probed with the preflight, because it rate-limits before validating and a POST would use up one of the caller's reset slots. Requests send no credentials and time out after 10 seconds, so the script is safe to run against production:

```bash
node scripts/smoke-edge-functions.mjs https://<project-ref>.supabase.co/functions/v1
```

Admin, team-manager and scheduler paths must only be tested against a local Supabase, never against production.

### Rollback

Functions deploy independently of git, so a bad deploy is undone by redeploying earlier source, not by reverting a merge. Commit `9e9a790` is the last source from before the shared-helper migration (`_shared/` CORS and auth modules); every function there is self-contained.

1. Check out the source you want to restore into a scratch worktree, so the working copy stays untouched:

   ```bash
   git worktree add ../bmx-cal-rollback 9e9a790
   cd ../bmx-cal-rollback
   ```

2. Redeploy only the broken function (the project ref is in `docs/env.md`):

   ```bash
   supabase functions deploy <function-name> --project-ref <project-ref>
   ```

   A function that imports from `supabase/functions/_shared/` must be redeployed together with that directory, so roll back to a commit that contains the matching `_shared/` version, not just the function file.

3. Verify with the smoke script (see above). It must pass before you consider the rollback done:

   ```bash
   node scripts/smoke-edge-functions.mjs https://<project-ref>.supabase.co/functions/v1
   ```

4. Remove the scratch worktree with `git worktree remove ../bmx-cal-rollback`, then fix forward on a `hotfix/<name>` branch from `master` (see "Hotfix" in `docs/releases.md`) and redeploy only after the fix is merged.

`verify_jwt` is read from `supabase/config.toml` at the commit you deploy from, so a rollback also restores that commit's JWT settings. Compare it with the current file before redeploying a function whose setting changed.

#### Local dry-run

The rollback source was dry-run on 2026-11-12: commit `9e9a790` checked out into a scratch worktree, served with `supabase functions serve --env-file <file>` on a local stack, and `scripts/smoke-edge-functions.mjs http://127.0.0.1:54321/functions/v1` passed 21/21. Notes if you repeat it:

- `supabase/config.toml` has no `project_id`; add one in the scratch copy before `supabase start`.
- The committed migrations do not replay on an empty database (`20260314125514_add_missing_uec_cup_rounds.sql` inserts events that reference production-only event types). Move `supabase/migrations/` aside in the scratch copy; the smoke checks need no schema. Exclude services you do not need, for example `supabase start -x studio,imgproxy,logflare,vector,mailpit,realtime,storage-api,postgres-meta`.
- The `9e9a790`-era functions check that their secrets exist before they check auth or input, so pass dummy values for `YOUTUBE_API_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `RESEND_API_KEY` and `CONTACT_EMAIL` in the env file, or three functions answer 5xx instead of 401/400.
- `functions serve` proves the old source runs and answers correctly. It does not exercise `supabase functions deploy`, which needs a remote project.
