/*
  # Event types: short code and per-team unique names

  - `short_code` (max 4 chars) is shown on the calendar label. Existing types keep the
    code they show today; a trigger fills an empty code from the name on insert.
  - Name uniqueness moves from global to "per team, ignoring case" (public types share one scope),
    so teams can have several types and may reuse a name another team uses.
  - `custom_color` tells the app whether an admin picked the color. The six built-in types
    (false) keep their design-token look until an admin changes their color or code; every
    other type (true) is drawn from `color_code`.
  - Admins can already insert and update `event_types`; no policy change.
*/

ALTER TABLE event_types ADD COLUMN IF NOT EXISTS short_code text NOT NULL DEFAULT '';
ALTER TABLE event_types ADD COLUMN IF NOT EXISTS custom_color boolean NOT NULL DEFAULT true;

UPDATE event_types SET custom_color = false
WHERE team_id IS NULL
  AND name IN ('Cycling Vlaanderen', 'Belgian Cycling', 'Wallonie Cycling', '3 Nations Cup', 'European Cup', 'World Cup');

UPDATE event_types SET short_code = CASE name
  WHEN 'Cycling Vlaanderen' THEN 'CV'
  WHEN 'Belgian Cycling' THEN 'TC'
  WHEN 'Wallonie Cycling' THEN 'CW'
  WHEN '3 Nations Cup' THEN '3NC'
  WHEN 'European Cup' THEN 'EC'
  WHEN 'World Cup' THEN 'WC'
  ELSE upper(left(trim(name), 3))
END
WHERE short_code = '';

ALTER TABLE event_types
  ADD CONSTRAINT event_types_short_code_length CHECK (char_length(short_code) <= 4);

CREATE OR REPLACE FUNCTION event_types_default_short_code() RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.short_code IS NULL OR trim(NEW.short_code) = '' THEN
    NEW.short_code := upper(left(trim(NEW.name), 3));
  ELSE
    NEW.short_code := upper(trim(NEW.short_code));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS event_types_default_short_code ON event_types;
CREATE TRIGGER event_types_default_short_code
  BEFORE INSERT OR UPDATE ON event_types
  FOR EACH ROW EXECUTE FUNCTION event_types_default_short_code();

ALTER TABLE event_types DROP CONSTRAINT IF EXISTS event_types_name_key;

CREATE UNIQUE INDEX IF NOT EXISTS event_types_team_name_unique
  ON event_types (COALESCE(team_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));
