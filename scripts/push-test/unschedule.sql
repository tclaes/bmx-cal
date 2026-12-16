-- Stops the temporary push test early. Safe to run when the job is already gone.
SELECT cron.unschedule('push-test-3-days')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'push-test-3-days');
