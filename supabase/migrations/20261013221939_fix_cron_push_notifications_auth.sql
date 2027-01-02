/*
  # Fix push-notifications cron: inline service role key

  ## Problem
  The cron job used `current_setting('app.supabase_service_role_key')` to
  build the Authorization header, but that custom GUC was never set and
  `ALTER DATABASE ... SET` is not permitted for it. The cron was firing
  with an empty bearer token, so the edge function rejected every call.

  ## Fix
  Inline the service role key directly in the cron command. Also drop the
  `eventTypes` filter from the body since the edge function doesn't use it
  (it already filters by user_event_selections).

  ## Note
  The key that stood here was revoked and removed from this file. The jobs
  are rescheduled by 20261017200010 to authenticate via cron_auth_tokens,
  so the placeholder below is never used after all migrations have run.
*/

SELECT cron.unschedule('send-push-notifications-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-push-notifications-daily');

SELECT cron.schedule(
  'send-push-notifications-daily',
  '0 7 * * *',
  $$
  SELECT net.http_post(
    url     := 'https://wateawaecktywtlfhomn.supabase.co/functions/v1/send-push-notifications',
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'Authorization', 'Bearer revoked-key-removed'
    ),
    body    := '{"daysBefore": [7, 1]}'::jsonb
  );
  $$
);
