# Automated Background Jobs (Cron Jobs)

This project uses PostgreSQL's `pg_cron` extension to run automated background tasks.

## Overview

These jobs run on a schedule:

### 1. JSTiming Sync (Weekly)
- **Name**: `sync-jstiming-weekly`
- **Schedule**: Every Tuesday at 06:00 UTC
- **Function**: `/functions/v1/sync-jstiming`
- **Purpose**: Syncs event data from JSTiming API to keep registration links and event details current

### 2. Instagram posts (weekly)
- **Names**: `instagram-preview-weekly` (Wednesday 17:00 UTC) and `instagram-post-weekly` (Thursday 17:00 UTC)
- **Function**: `/functions/v1/instagram-post`
- **Purpose**: announce the races from Friday up to the next Thursday on [@bmxkalender.be](https://www.instagram.com/bmxkalender.be/). See "Instagram posts" below.

## Configuration

The JSTiming cron job is configured in the database migration:
- `supabase/migrations/20260315205718_fix_cron_jobs_pg_net_schema.sql`

They use `pg_cron.schedule()` to schedule tasks and `extensions.http_post()` to call Edge Functions.

## Monitoring

### Check Active Cron Jobs

```sql
SELECT
  jobid,
  jobname,
  schedule,
  active,
  command
FROM cron.job
ORDER BY jobname;
```

### View Cron Job Execution History

```sql
SELECT
  j.jobname,
  r.runid,
  r.job_pid,
  r.database,
  r.status,
  r.return_message,
  r.start_time,
  r.end_time
FROM cron.job_run_details r
JOIN cron.job j ON j.jobid = r.jobid
ORDER BY r.start_time DESC
LIMIT 20;
```

### Check Sync Logs

```sql
SELECT
  id,
  job_name,
  status,
  message,
  created_at
FROM sync_logs
ORDER BY created_at DESC
LIMIT 10;
```

## Manual Testing

You can manually trigger the edge functions for testing:

### Test JSTiming Sync
```bash
curl -X POST "https://wateawaecktywtlfhomn.supabase.co/functions/v1/sync-jstiming" \
  -H "Authorization: Bearer <YOUR_ANON_KEY>" \
  -H "Content-Type: application/json"
```

## Instagram posts

Wednesday's job emails the card and the caption to the admin. Thursday's job posts them, with the races as they are at that moment. A week without races has no email and no post. The feature flag `instagram_posts` ("Feature flags" in the admin dashboard) turns posting on and off; previews are sent either way.

Run the SQL below in the Supabase SQL editor. The state of every week is in one table:

```sql
SELECT period_start, status, skip, error, media_id, updated_at FROM instagram_posts ORDER BY period_start DESC;
```

### Stop one week's post

After the preview and before Thursday 17:00 UTC, with the Friday from the email:

```sql
UPDATE instagram_posts SET skip = true WHERE period_start = '2027-03-05';
```

### Try a post again

A post that failed is never repeated by itself. **Look at the Instagram profile first**: after "Publishing the post failed" it can be online anyway.

```sql
UPDATE instagram_posts SET status = 'previewed', skip = false, error = null WHERE period_start = '2027-03-05';

SELECT net.http_post(
  url     := 'https://wateawaecktywtlfhomn.supabase.co/functions/v1/instagram-post',
  headers := jsonb_build_object(
    'Content-Type',  'application/json',
    'Authorization', 'Bearer ' || (SELECT token FROM cron_auth_tokens WHERE name = 'instagram-post')
  ),
  body    := '{"job": "post", "period_start": "2027-03-05"}'::jsonb,
  timeout_milliseconds := 120000
);
```

With `"job": "preview"` the same call sends a preview, for example when Wednesday's failed. Send that before a post: without a preview nothing is posted.

### Set or replace the access token

Instagram's token lasts 60 days and is renewed every Wednesday. A new one is only needed the first time, or when the renewals failed for weeks. Generate it in Meta's App Dashboard (Instagram > API setup with Instagram login > Generate access tokens), and note the account id shown there. Then:

```sql
INSERT INTO instagram_credentials (account_id, access_token, expires_at)
VALUES ('<account id>', '<token>', now() + interval '60 days')
ON CONFLICT (id) DO UPDATE
SET account_id = excluded.account_id, access_token = excluded.access_token,
    expires_at = excluded.expires_at, updated_at = now();
```

Never put the token in the repository, an issue or a chat. A token can only be renewed once it is a day old, so a renewal on the day it was made fails with an email; the next Wednesday it works.

## Troubleshooting

### Cron Job Not Running

1. **Check if pg_cron is enabled**:
   ```sql
   SELECT * FROM pg_extension WHERE extname = 'pg_cron';
   ```

2. **Check if jobs are active**:
   ```sql
   SELECT jobname, active FROM cron.job;
   ```

3. **View recent errors**:
   ```sql
   SELECT
     j.jobname,
     r.status,
     r.return_message,
     r.start_time
   FROM cron.job_run_details r
   JOIN cron.job j ON j.jobid = r.jobid
   WHERE r.status = 'failed'
   ORDER BY r.start_time DESC
   LIMIT 10;
   ```

### Edge Function Errors

1. **Check Edge Function logs** in Supabase Dashboard:
   - Go to Edge Functions → Logs
   - Filter by function name

2. **Verify secrets are configured**:

### Common Issues

**"pg_net extension not found"**
- This was fixed in migration `20260315205718_fix_cron_jobs_pg_net_schema.sql`
- The migration updates cron jobs to use `extensions.http_post()` instead of `net.http_post()`

**"No UEC events today"**
- This is normal if there are no UEC events scheduled for the current date
- The function only processes events where `date = today`

## Architecture

```
┌─────────────────┐
│   PostgreSQL    │
│    pg_cron      │
│                 │
│  Every Tue 06:00│──────┐
│  Every Day 08:00│──┐   │
└─────────────────┘  │   │
                     │   │
                     ▼   ▼
              ┌──────────────────┐
              │  extensions.     │
              │  http_post()     │
              └──────────────────┘
                     │
                     ▼
              ┌──────────────────┐
              │  Edge Functions  │
              │                  │
              │ • sync-jstiming  │
              └──────────────────┘
                     │
                     ▼
              ┌──────────────────┐
              │   Supabase DB    │
              │                  │
              │ • events         │
              │ • sync_logs      │
              └──────────────────┘
```

## Testing

Run the automated tests:
```bash
npm test -- src/tests/cron-jobs.test.ts
```

This verifies:
- Database connection
- pg_cron extension is enabled
- pg_net is in the extensions schema
- sync_logs table exists
- Cron jobs are configured correctly
