/*
# Weekly Instagram posts

Tables, storage and schedule for the `instagram-post` edge function (docs/cron-jobs.md, "Instagram posts").

1. New tables, both only for the service role: row level security on, no policies, no rights for
   `anon` and `authenticated`, as for `cron_auth_tokens`.
   - `instagram_posts`: one row per period (Friday to Thursday), so a period cannot be posted twice.
   - `instagram_credentials`: at most one row with the account id and its access token. The migration
     leaves it empty; the admin adds the first token by hand.
2. Feature flag `instagram_posts`, off: previews are mailed, nothing is posted.
3. Public storage bucket `instagram` for the card images, because Instagram downloads them. There is no
   policy on it, so only the service role can write.
4. Cron token and two weekly jobs: preview on Wednesday 17:00 UTC, post on Thursday 17:00 UTC.

Running it again changes nothing.
*/

CREATE TABLE IF NOT EXISTS public.instagram_posts (
  period_start date PRIMARY KEY CHECK (extract(isodow FROM period_start) = 5),
  status text NOT NULL DEFAULT 'previewed' CHECK (status IN ('previewed', 'publishing', 'published', 'failed')),
  skip boolean NOT NULL DEFAULT false,
  content_hash text NOT NULL,
  image_path text NOT NULL,
  caption text NOT NULL,
  media_id text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.instagram_credentials (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  account_id text NOT NULL,
  access_token text NOT NULL,
  expires_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.instagram_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instagram_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.instagram_posts, public.instagram_credentials FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.instagram_posts, public.instagram_credentials TO service_role;

INSERT INTO public.feature_flags (key, enabled) VALUES ('instagram_posts', false)
ON CONFLICT (key) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('instagram', 'instagram', true, 8388608, ARRAY['image/jpeg'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cron_auth_tokens (name, token) VALUES ('instagram-post', gen_random_uuid()::text)
ON CONFLICT (name) DO NOTHING;

-- cron.schedule replaces a job with the same name.
SELECT cron.schedule(
  'instagram-preview-weekly',
  '0 17 * * 3',
  $$
  SELECT net.http_post(
    url     := 'https://wateawaecktywtlfhomn.supabase.co/functions/v1/instagram-post',
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'Authorization', 'Bearer ' || (SELECT token FROM cron_auth_tokens WHERE name = 'instagram-post')
    ),
    body    := '{"job": "preview"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);

SELECT cron.schedule(
  'instagram-post-weekly',
  '0 17 * * 4',
  $$
  SELECT net.http_post(
    url     := 'https://wateawaecktywtlfhomn.supabase.co/functions/v1/instagram-post',
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'Authorization', 'Bearer ' || (SELECT token FROM cron_auth_tokens WHERE name = 'instagram-post')
    ),
    body    := '{"job": "post"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
