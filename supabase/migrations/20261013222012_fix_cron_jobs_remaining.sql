/*
  # Fix remaining cron jobs: inline URL and service role key

  ## Problem
  The sync-jstiming and search-uec-livestream cron jobs also use
  `current_setting('app.supabase_url')` and
  `current_setting('app.supabase_service_role_key')` which are NULL.
  Same root cause as the push-notifications job.

  ## Fix
  Reschedule both with the URL and service role key inlined.

  ## Note
  The key that stood here was revoked and removed from this file. The jobs
  are rescheduled by 20261017200010 to authenticate via cron_auth_tokens,
  so the placeholder below is never used after all migrations have run.
*/

SELECT cron.unschedule('sync-jstiming-weekly')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'sync-jstiming-weekly');

SELECT cron.schedule(
  'sync-jstiming-weekly',
  '0 6 * * 2',
  $$
  SELECT net.http_post(
    url    := 'https://wateawaecktywtlfhomn.supabase.co/functions/v1/sync-jstiming',
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'Authorization', 'Bearer revoked-key-removed'
    ),
    body   := '{}'::jsonb
  );
  $$
);

SELECT cron.unschedule('search-uec-livestream-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'search-uec-livestream-daily');

SELECT cron.schedule(
  'search-uec-livestream-daily',
  '0 8 * * *',
  $$
  SELECT net.http_post(
    url     := 'https://wateawaecktywtlfhomn.supabase.co/functions/v1/search-uec-livestream',
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'Authorization', 'Bearer revoked-key-removed'
    ),
    body    := '{}'::jsonb
  );
  $$
);
