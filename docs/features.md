## Features

### Public

- Browse and filter BMX events by type, date range, team, and search
- Subscribe to the full public calendar in Google or Apple Calendar, or copy the link `https://bmxkalender.be/calendar.ics` (no account needed). The feed holds the public events (races, training and so on) from 1 January of the previous year, with Dutch added text; cancelled races get "AFGELAST:" before the title and team events are never included. Calendar apps can take up to a day to show changes. The control is in the desktop sidebar and below the race list on narrower screens
- Event cards with registration status, deadlines, location maps, and livestream links
- Race page with an explanation of the race type, the track, and the next races at that track and of that type; readable without JavaScript for public races from the past 12 months onwards
- Short introduction above the calendar on the home page, collapsed to one sentence on phones
- Beginner-friendly guide pages: racing guide, FAQ, race-day checklist, track directory
- About and get-in-touch pages
- Privacy policy and terms of service
- Multi-language support: English, Dutch, French (user-switchable). Public pages have an address per language (`/faq`, `/fr/faq`, `/en/faq`); a first-time visitor with another browser language gets a link to theirs
- PWA install prompt and update notifications
- Google's consent message (Privacy & messaging, an IAB TCF certified CMP) for analytics and ad cookies; the footer's Cookie settings reopens it. Until Google serves that message, our own banner asks about analytics cookies only (see `docs/ads.md`)
- AdSense ads on the home page only, for signed-out visitors in the browser who allowed ads, behind the `home_ads` flag: one sidebar ad from 1024px, one ad in the race list below that. AdSense is not downloaded anywhere else. See `docs/ads.md`

### Authenticated Users

- Build a personal BMX season calendar ("My Events") by selecting races from the shared calendar
- Export personal calendar to iCal for Apple, Google, or Outlook
- Save and manage multiple named calendars
- Subscribe to my calendar (signed in, behind the `personal_calendar_feed` flag): a private feed address `https://bmxkalender.be/feed/<token>/calendar.ics` with only the selected races, for Google or Apple Calendar or to copy. It follows the selection as it changes, includes team events while the user is in the team, and its added text is in the app language (stored each time the block is opened). Reset link (after a confirmation) makes the old address stop working at once
- User profile page

### Team Managers

- Team manager dashboard
- Create and manage team-specific events. A team can have several event types; the manager picks one per event
- Manage team members

### Admins

- Admin dashboard with event management, document upload, bug reports panel, and team member manager
- Event editor with full CRUD on events and locations
- Event types panel in the dashboard: add types and change their name, color and short code, for public types and team types (a team may have several). Names are unique per team, ignoring case. The type label on the calendar uses the stored color and code; the six built-in types (CV, TC, CW, 3NC, EC, WC) keep their design-token look until an admin changes their color or code (`custom_color`). Label text is black or white, whichever contrasts more. Deleting or merging types is not possible
- Bulk import events from CSV, Excel, iCal, or PDF files
- View import history and sync logs
- Bug report triage with GitHub issue integration
- Turn feature flags on and off from the admin dashboard ("Feature flags"). Flags live in the `feature_flags` table, are readable by everyone, and a feature is off while its flag is missing, not loaded yet or unreadable. A change reaches visitors on their next load. Currently: `notifications` (deadline notification settings on the profile page and a link to them on My calendar, off by default), `personal_calendar_feed` (Subscribe to my calendar on My calendar, and the feed itself, off by default) and `instagram_posts` (the weekly Instagram post about the coming races, off by default; off, only the preview emails are sent, see [cron-jobs.md](cron-jobs.md)).
