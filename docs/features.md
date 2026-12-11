## Features

### Public

- Browse and filter BMX events by type, date range, team, and search
- Subscribe to the full public calendar in Google or Apple Calendar, or copy the link `https://bmxkalender.be/calendar.ics` (no account needed). The feed holds the public events (races, training and so on) from 1 January of the previous year, with Dutch added text; cancelled races get "AFGELAST:" before the title and team events are never included. Calendar apps can take up to a day to show changes. The control is in the desktop sidebar and below the race list on narrower screens
- Event cards with registration status, deadlines, location maps, and livestream links
- Beginner-friendly guide pages: racing guide, FAQ, race-day checklist, track directory
- About and get-in-touch pages
- Privacy policy and terms of service
- Multi-language support: English, Dutch, French (auto-detected, user-switchable)
- PWA install prompt and update notifications
- Cookie consent banner with granular settings
- AdSense integration with route-level ad suppression on utility/auth screens. AdSense loads only after the visitor accepts ad cookies, and only once the page has loaded (`src/layout/third-party-scripts.ts`); visitors who reject or have not chosen see no ads

### Authenticated Users

- Build a personal BMX season calendar ("My Events") by selecting races from the shared calendar
- Export personal calendar to iCal for Apple, Google, or Outlook
- Save and manage multiple named calendars
- User profile page

### Team Managers

- Team manager dashboard
- Create and manage team-specific events and event types
- Manage team members

### Admins

- Admin dashboard with event management, document upload, bug reports panel, and team member manager
- Event editor with full CRUD on events, locations, and event types
- Bulk import events from CSV, Excel, iCal, or PDF files
- View import history and sync logs
- Bug report triage with GitHub issue integration
- Turn feature flags on and off from the admin dashboard ("Feature flags"). Flags live in the `feature_flags` table, are readable by everyone, and a feature is off while its flag is missing, not loaded yet or unreadable. A change reaches visitors on their next load. Currently: `notifications` (deadline notifications block on My calendar, off by default).
