/*
  # Make the admin check of the user lookup functions null-safe

  1. Problem
     - A normal account has no `role` in app_metadata, so `role != 'admin'` and
       `NOT (role = 'admin')` are NULL, not true. `IF NULL` skips the RAISE, so the
       access check did not reject accounts without a role.

  2. Change
     - Both functions compare with IS [NOT] DISTINCT FROM, which is never NULL.
     - What admins and team managers get stays the same. Grants are unchanged.
*/

CREATE OR REPLACE FUNCTION public.get_all_users()
RETURNS TABLE(id uuid, email text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF ((auth.jwt() -> 'app_metadata') ->> 'role') IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT u.id, u.email::text
  FROM auth.users u
  ORDER BY u.email;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_users_by_ids(user_ids uuid[])
RETURNS TABLE(id uuid, email text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  is_admin boolean;
  is_manager boolean;
BEGIN
  is_admin := ((auth.jwt() -> 'app_metadata') ->> 'role') IS NOT DISTINCT FROM 'admin';
  is_manager := EXISTS (
    SELECT 1 FROM public.team_managers WHERE team_managers.user_id = auth.uid()
  );

  IF NOT is_admin AND NOT is_manager THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  IF is_admin THEN
    RETURN QUERY
    SELECT u.id, u.email::text
    FROM auth.users u
    WHERE u.id = ANY(user_ids)
    ORDER BY u.email;
  ELSE
    RETURN QUERY
    SELECT u.id, u.email::text
    FROM auth.users u
    WHERE u.id = ANY(user_ids)
      AND (
        u.id = auth.uid()
        OR EXISTS (
          SELECT 1
          FROM public.team_members tm
          JOIN public.team_managers mg ON mg.team_id = tm.team_id
          WHERE tm.user_id = u.id AND mg.user_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1
          FROM public.team_managers other
          JOIN public.team_managers mg ON mg.team_id = other.team_id
          WHERE other.user_id = u.id AND mg.user_id = auth.uid()
        )
      )
    ORDER BY u.email;
  END IF;
END;
$function$;
