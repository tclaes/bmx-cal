-- Temporary push test: once a day at 18:00 UTC (19:00 Brussels in winter) for three days,
-- replay the real deadline reminder for ONE user, as if one of their selected races closes
-- tomorrow. Titles start with "[Test] ". Run by hand in the production SQL editor; this is
-- not a migration, so local and test databases never get the job.
--
-- Fill in before running:
--   :user_id     the auth.users id of the tester (never commit it; the repo is public)
--   :last_day    the last test day, YYYY-MM-DD (the job removes itself the day after)
--
-- Day N (0, 1, 2) picks the tester's selected race with the N-th latest past deadline, so
-- each day shows a different race. Evidence per run: cron.job_run_details, net._http_response
-- (kept ~6 hours) and the function's "push":"summary" log line.

SELECT cron.unschedule('push-test-3-days')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'push-test-3-days');

SELECT cron.schedule(
  'push-test-3-days',
  '0 18 * * *',
  format($job$
    -- Past the last day: remove this job and send nothing.
    SELECT cron.unschedule('push-test-3-days') WHERE current_date > %2$L::date;

    SELECT net.http_post(
      url     := 'https://wateawaecktywtlfhomn.supabase.co/functions/v1/send-push-notifications',
      headers := jsonb_build_object(
        'Content-Type',  'application/json',
        'Authorization', 'Bearer ' || (SELECT token FROM cron_auth_tokens WHERE name = 'send-push-notifications')
      ),
      body    := jsonb_build_object(
        'daysBefore', jsonb_build_array(1),
        'onlyUserId', %1$L,
        'asOf', (
          SELECT to_char(e.registration_deadline - 1, 'YYYY-MM-DD')
          FROM user_event_selections s
          JOIN events e ON e.id = s.event_id
          WHERE s.user_id = %1$L::uuid
            AND e.registration_deadline < current_date
          ORDER BY e.registration_deadline DESC
          OFFSET GREATEST(0, 2 - (%2$L::date - current_date))
          LIMIT 1
        )
      )
    )
    WHERE current_date <= %2$L::date;
  $job$, :'user_id', :'last_day')
);
