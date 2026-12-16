# Design

## Decisions

- **GA4 recommended event `sign_up`**, not the older `trackEvent(category, action)` shape. GA recognises the name and shows it in standard reports; the `method` parameter is the recommended one.
- **Sent from the client, right after `supabase.auth.signUp` succeeds**, before the automatic login. A failed signup sends nothing; if the login afterwards fails, the account exists, so the event is still correct.
- **No server-side tracking** (Measurement Protocol from a database trigger or edge function): it would need a GA API secret and would bypass the visitor's consent choice. GA's count is a trend; Supabase Auth stays the exact source.
- **No personal data**: no `user_id`, email or Supabase id goes to GA.

## Risks

- GA undercounts: visitors who decline cookies are only sent as cookieless pings, and ad blockers stop GA entirely. Documented in `docs/analytics.md`.
