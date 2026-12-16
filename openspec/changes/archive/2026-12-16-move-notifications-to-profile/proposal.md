# Proposal

## Why

The deadline notification settings (web push) sit on My calendar, between the saved calendars and the race list. They are a per-user, per-device setting you turn on once and only work when signed in, so they belong with the other account settings on the profile page (#184). The profile page is its own lazy chunk, so the push UI no longer loads with My calendar.

## What Changes

- The settings block moves to its own component on the profile page, shown as the first card. Enable, disable and the test notification work exactly as before: same `PushService` calls, same `send-push-notifications` payload (`{ test: true }`).
- The `notifications` feature flag stays the only gate, and only signed-in users see the block.
- My calendar no longer shows the block and makes no push calls. While the flag is on, signed-in users see one line there that links to the profile page.
- Translation keys move from `myEvents.notif*` to `profile.notif*` (nl, fr, en). Unused keys (`profile.notifications*`, `myEvents.notifSelectTypes`, `myEvents.notifNoTypes`) are removed.

## Capabilities

### New Capabilities

- `profile`: the account settings page; holds the notification settings.

### Modified Capabilities

- `my-calendar`: the notification settings leave the page; a hint links to the profile.

## Non-goals

- No change to subscription storage, the scheduled sender or who gets reminders.
