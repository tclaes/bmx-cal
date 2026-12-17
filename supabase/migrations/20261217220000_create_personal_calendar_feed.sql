/*
# Personal calendar feed (issue 185)

## Purpose
A signed-in user can subscribe to a private iCal feed of the races they selected
(`user_event_selections`), at https://bmxkalender.be/feed/<token>/calendar.ics.
Calendar apps cannot sign in, so the secret token in the address is the credential.
See openspec/specs/personal-calendar-feed.

## New table
- `calendar_feed_tokens`: at most one row per user.
  - `token`: 32 random bytes, base64url (43 characters). Stored as is, so the same link can be
    shown again on every device; only its owner can read it.
  - `locale`: language of the text the feed adds (calendar name, cancelled prefix, description).
  - Removed with the user (cascade), so the address stops working when the account is deleted.

## Functions
- `calendar_feed_token(p_locale)` (authenticated): the caller's token, created on first use;
  also stores the app language the user has now.
- `reset_calendar_feed_token(p_locale)` (authenticated): replaces the caller's token, so the old
  address stops working at once.
- `personal_calendar_feed_locale(p_token)` (anon): the token's language, or null for an unknown token.
- `personal_calendar_feed_events(p_token, p_from)` (anon): the token owner's selected events from
  `p_from` on, with the event type and location fields the public feed uses. Team events only while
  the owner is a member or manager of the team. The edge function filters, orders and pages the rows.

## Feature flag
- `personal_calendar_feed`, off.

## Security
- RLS on the table: the owner can only read their row. Writes only go through the functions,
  which take the user from auth.uid(), never from a parameter.
- The anon functions are security definer with an empty search_path and take only a token;
  they return nothing for an unknown token and only fields the public feed already shows.
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS public.calendar_feed_tokens (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  locale text NOT NULL DEFAULT 'nl' CHECK (locale IN ('nl', 'fr', 'en')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.calendar_feed_tokens ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.calendar_feed_tokens FROM anon, authenticated;
GRANT SELECT ON public.calendar_feed_tokens TO authenticated;

DROP POLICY IF EXISTS "Owners can read their calendar feed token" ON public.calendar_feed_tokens;
CREATE POLICY "Owners can read their calendar feed token"
ON public.calendar_feed_tokens FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

-- 32 random bytes as base64url without padding: 43 characters, safe in a URL path segment.
CREATE OR REPLACE FUNCTION public.new_calendar_feed_token()
RETURNS text
LANGUAGE sql
VOLATILE
SET search_path = ''
AS $$
  SELECT rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
$$;

REVOKE ALL ON FUNCTION public.new_calendar_feed_token() FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.calendar_feed_token(p_locale text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_token text;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;

  -- One statement, so two devices opening the block at the same time get the same token.
  INSERT INTO public.calendar_feed_tokens (user_id, token, locale)
  VALUES (v_user, public.new_calendar_feed_token(), p_locale)
  ON CONFLICT (user_id) DO UPDATE SET locale = excluded.locale
  RETURNING token INTO v_token;

  RETURN v_token;
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_calendar_feed_token(p_locale text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_token text;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.calendar_feed_tokens (user_id, token, locale)
  VALUES (v_user, public.new_calendar_feed_token(), p_locale)
  ON CONFLICT (user_id) DO UPDATE
    SET token = excluded.token, locale = excluded.locale, created_at = now()
  RETURNING token INTO v_token;

  RETURN v_token;
END;
$$;

REVOKE ALL ON FUNCTION public.calendar_feed_token(text) FROM public, anon;
REVOKE ALL ON FUNCTION public.reset_calendar_feed_token(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.calendar_feed_token(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reset_calendar_feed_token(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.personal_calendar_feed_locale(p_token text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT locale FROM public.calendar_feed_tokens WHERE token = p_token;
$$;

CREATE OR REPLACE FUNCTION public.personal_calendar_feed_events(p_token text, p_from date)
RETURNS TABLE (
  id uuid,
  title text,
  description text,
  date date,
  end_date date,
  start_time time,
  end_time time,
  location text,
  status text,
  event_type_name text,
  location_name text,
  location_address text,
  location_city text,
  location_postal_code text,
  location_country text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    e.id, e.title, e.description, e.date, e.end_date, e.start_time, e.end_time, e.location, e.status,
    et.name, l.name, l.address, l.city, l.postal_code, l.country
  FROM public.calendar_feed_tokens t
  JOIN public.user_event_selections s ON s.user_id = t.user_id
  JOIN public.events e ON e.id = s.event_id
  LEFT JOIN public.event_types et ON et.id = e.event_type_id
  LEFT JOIN public.locations l ON l.id = e.location_id
  WHERE t.token = p_token
    AND e.date >= p_from
    AND (
      e.team_id IS NULL
      OR EXISTS (SELECT 1 FROM public.team_members m WHERE m.team_id = e.team_id AND m.user_id = t.user_id)
      OR EXISTS (SELECT 1 FROM public.team_managers g WHERE g.team_id = e.team_id AND g.user_id = t.user_id)
    );
$$;

REVOKE ALL ON FUNCTION public.personal_calendar_feed_locale(text) FROM public;
REVOKE ALL ON FUNCTION public.personal_calendar_feed_events(text, date) FROM public;
GRANT EXECUTE ON FUNCTION public.personal_calendar_feed_locale(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.personal_calendar_feed_events(text, date) TO anon, authenticated;

INSERT INTO public.feature_flags (key, enabled) VALUES ('personal_calendar_feed', false)
ON CONFLICT (key) DO NOTHING;
