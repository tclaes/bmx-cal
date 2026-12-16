# Proposal

## Why

Anyone can subscribe to the public calendar (`https://bmxkalender.be/calendar.ics`), but that feed always holds every public race. A rider who starred the races they actually ride can only get those into their calendar app by exporting an `.ics` file from the personal calendar page. That file is a snapshot: a changed date, a new location or a cancellation never reaches their calendar.

Tracks GitHub issue 185.

## What Changes

- Every signed-in user gets a private feed address, `https://bmxkalender.be/feed/<token>/calendar.ics`, with an unguessable token, because calendar apps cannot sign in.
- The feed holds only the races in the user's selection (the starred races, `user_event_selections`), built with the same iCal builder and guarantees as the public feed: stable entries, valid iCal text, a cancelled prefix, and no empty calendar when the database cannot be read.
- The added text (calendar name, cancelled prefix, description) is in the user's language (nl, fr or en), not always Dutch as in the public feed.
- The user can reset the address. The old address then stops working at once.
- The personal calendar page gets a "Subscribe to my calendar" block for signed-in users: Google Calendar, Apple Calendar, copy link and reset link, in nl, fr and en.
- New table `calendar_feed_tokens`, a database function that returns a token's events to the anon role, a new edge function `personal-calendar-feed` and a Netlify redirect.
- Everything is behind a new feature flag `personal_calendar_feed`, off by default.

## Capabilities

### New Capabilities

- `personal-calendar-feed`: the private, per-user iCal feed of the selected races, its address and its reset.

### Modified Capabilities

- `my-calendar`: the page offers the subscribe block for the personal feed to signed-in users while the flag is on.

## Non-goals

- No change to the public feed (`calendar-feed`).
- No feed for signed-out visitors: their selection lives only on their device.
- Saved named calendars (`user_calendars`) get no feed of their own in this change (Tom chose the live selection).
- No push to calendar apps: they keep polling the address on their own schedule.
- No per-user settings for the feed (period, types); the language follows the app language.
