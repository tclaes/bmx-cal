# Proposal

## Why

Turning deadline notifications off on one device removed them on all of the user's devices. `PushService.unsubscribe()` unsubscribed the current browser and then deleted every `push_subscriptions` row of the signed-in user. The other devices kept their browser subscription, so their toggle still showed "on", but the scheduled sender had no row for them any more and they silently got no reminders.

Tracks GitHub issue 194.

## What Changes

- `PushService.unsubscribe()` deletes only the row whose `endpoint` matches this browser's push subscription.
- When this browser has no push subscription, nothing is deleted.
- Unit tests: with two stored rows, turning push off removes only the current device's row; without a browser subscription nothing is deleted.

## Capabilities

### New Capabilities

- `push-notifications`: device-level push behaviour, shared by every page that shows the notification toggle.

## Non-goals

- No change to the schema, the scheduled sender (`send-push-notifications`) or its cron job.
- No change to where the notification settings are shown (see issue 184).
