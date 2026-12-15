# Proposal

## Why

The account call-to-action is hidden below 1024px, so visitors on phones, the main audience, never see why they would create an account. On desktop it sits below the filters, where it is easy to miss.

## What Changes

- Signed-out visitors get a compact sign-up card: a headline, one line of text, a create-account button and a sign-in link.
- Below 1024px the card sits below the next race. The visitor can close it; it then stays hidden on that device for 30 days.
- From 1024px the card sits at the top of the sidebar, above the filters, and cannot be closed.
- From 1024px, signed-out visitors see search and race types directly; the date range and "show past events" are behind a "More filters" control.
- The card replaces the current call-to-action block with its list of benefits.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `calendar-overview`: where the account call-to-action appears, closing it, and the desktop filter layout for signed-out visitors.

## Impact

- `src/features/calendar/`: `AccountCTA.svelte`, `CalendarView.svelte`, `EventList.svelte`, `EventFilters.svelte`
- `src/i18n/`: new and removed texts in nl, fr and en
- Browser storage on the visitor's device: the time the card was closed. No database, API or account change.
- Related: issue #137 also changes the type filter chips.
