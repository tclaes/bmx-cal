# Tasks

- [x] Pure push helpers in `supabase/functions/_shared/push.ts` (status code, gone check, failure reason, target dates, days label, scheduled test options) with unit tests
- [x] `send-push-notifications`: per-device results, summary log line, 404/410 cleanup via `statusCode`, `onlyUserId` and `asOf` for scheduled callers, `[Test] ` prefix
- [x] My calendar: show the test outcome (sent, failed, no device) without hiding the races, in nl, fr and en
- [x] `PushService.subscribe` upserts on `(user_id, endpoint)`
- [x] `scripts/push-test/schedule-3-day-test.sql` and `unschedule.sql`
