## Database

### Tables

| Table | Purpose |
|-------|---------|
| `events` | BMX events (title, date, location, registration, livestream, team, status) |
| `event_types` | Event categories (Race, Freestyle, etc.) with a color (`color_code`) and a short label code (`short_code`, max 4 characters, filled by a trigger from the name when empty), optionally team-scoped. A team may have several. Names are unique per team (public types share one scope), ignoring case. Admins manage them in the dashboard |
| `locations` | Physical locations with address, city, postal code, and maps URL |
| `teams` | BMX teams/clubs |
| `team_managers` | Links users to teams they manage |
| `team_members` | Links users to teams they belong to |
| `user_event_selections` | Events a user has selected for their personal calendar |
| `user_calendars` | Named saved calendars belonging to a user |
| `calendar_feed_tokens` | One secret token per user for their private calendar feed, with the language of the feed's text. Readable by its owner only; written only through `calendar_feed_token()` and `reset_calendar_feed_token()`, and read by the feed through `personal_calendar_feed_locale()` / `personal_calendar_feed_events()` (security definer, anon) |
| `import_logs` | File import history with success/error details |
| `sync_logs` | Cron job sync history |
| `bug_reports` | User-submitted bug reports with optional GitHub issue link |
| `app_release_policy` | Single row (`id = 1`) with an optional admin override of the minimum app version (`min_version`) and an optional localised `message`. See `docs/releases.md` |
| `feature_flags` | Named on/off switches (e.g. `notifications`), readable by everyone, changeable by admins, off by default; `updated_at`/`updated_by` are set by a trigger |
| `instagram_posts` | One row per week (its Friday) with the state of the Instagram post: `previewed`, `publishing`, `published` or `failed`; `skip` stops a week. Service role only, no policies |
| `instagram_credentials` | At most one row with the Instagram account id and access token. Service role only, no policies: never add one |
| `news` | News articles. The `title`, `excerpt` and `content` columns hold English; `translations` (`{"nl": {…}, "fr": {…}}`) holds the other languages. Every translated field is optional and falls back on its own to the English column; an empty `excerpt` hides the excerpt instead |

### Row Level Security (RLS)

RLS is enabled on all tables. Key policies:

- **Public read** on events, event_types, and locations (anon + authenticated)
- **Authenticated users** can manage their own `user_event_selections` and `user_calendars`
- **Team managers** can manage events, event types, and locations for their teams
- **Admins** have full CRUD on all tables, except `app_release_policy` (update only, see below) and the two `instagram_` tables (no access)
- **`app_release_policy`**: readable by anon + authenticated; only admins can update `min_version` and `message`. Inserting or deleting the row is not possible through the API
- Admin role is stored in `auth.users.raw_app_metadata` as `{"role": "admin"}`

### Migrations

All migrations are in `supabase/migrations/`. Apply them via the Supabase MCP `apply_migration` tool. Never use the Supabase CLI in this environment.

### Creating an Admin User

1. Go to your Supabase dashboard > Authentication > Users
2. Create a new user with email and password
3. Go to SQL Editor and run:

```sql
UPDATE auth.users
SET raw_app_metadata = raw_app_metadata || '{"role": "admin"}'::jsonb
WHERE email = 'your-admin@email.com';
```