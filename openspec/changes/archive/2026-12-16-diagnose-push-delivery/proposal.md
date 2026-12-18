# Proposal

## Why

Deadline notifications "do not work", and today nobody can tell why. Checked in production on 2026-12-16:

- The daily job runs and the function answers 200, but no race anyone selected has a future registration deadline, so it has sent nothing for days.
- The stored subscriptions of the admin date from August and are probably expired. Expired ones are never removed: the function looks for "410" in the error message, while web-push puts the status in `statusCode`.
- The test button on My calendar reports nothing when every device failed or no device is linked, because the function answers 200 either way. A failed test replaced the whole race list with the error.
- Turning push on again on a device that is still stored fails on the `(user_id, endpoint)` unique key.

Tom wants a test that sends him a real deadline notification once a day for three days, and a way to see per device what happened.

## What Changes

- `send-push-notifications` returns and logs the outcome per device (push service status and reason) plus one `"push":"summary"` log line per run.
- Subscriptions the push service reports as gone (404/410) are deleted, based on `statusCode`.
- Scheduled callers may pass `onlyUserId` (send only to that user, for that user's selected races) and `asOf` (pretend today is that date, so a past deadline can be replayed). `asOf` is refused without `onlyUserId`, and users and admins can't pass either. Replayed reminders get a `[Test] ` title prefix.
- The test button on My calendar shows how many devices got the test and on how many it failed, or that no device is linked. The race list stays visible.
- Turning push on upserts the subscription.
- `scripts/push-test/`: SQL to schedule (and stop) a temporary job that replays one deadline reminder per day for one user for three days, then removes itself. Run by hand in production, never as a migration, and the user id is filled in at run time.

## Capabilities

### Modified Capabilities

- `my-calendar`: the test notification shows its outcome.

## Non-goals

- No change to who gets real reminders or when (still 7 and 1 days before the deadline, at 17:00 UTC).
- The `notifications` flag stays as it is.
- No delivery receipts from devices: whether a notification appeared is confirmed by the tester.
