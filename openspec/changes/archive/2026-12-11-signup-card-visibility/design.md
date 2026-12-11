# Design

## Context

See proposal.md - Why. `CalendarView` holds the sidebar (filters, then export or `AccountCTA`) and hides `AccountCTA` below 1024px with CSS. The next race and the list are rendered by `EventList`. `EventFilters` is collapsed behind a toggle below 1024px and fully open from 1024px. The auth store starts as `loading: true` with no user. Mobile is the priority.

## Goals / Non-Goals

**Goals:**
- One card component for both placements.
- A signed-in user never sees the card, not even briefly.

**Non-Goals:**
- No change to the filters for signed-in users, or to filters below 1024px.
- No new content on the registration page for the benefits that leave the calendar page.
- No measuring of card views or clicks.

## Decisions

**Compact card instead of the current block.** The current block with three benefits is too tall to sit below the next race or above the filters. Alternative: keep the block and collapse all filters; rejected, because finding a race is the main task and filtering should not cost an extra click.

**Placement: below the next race, not above it.** Visitors come for the next race, so it stays first. Alternatives: a strip above the list (pushes the race down) and a card between race rows (easy to miss). When there is no next race, the card goes above whatever the list shows instead.

**Close for 30 days, stored on the device.** Store the closing time in `localStorage` and compare it on load. Alternative: close for the session only; rejected, a returning visitor would see it on every visit. If storage cannot be read or written, the card shows again; closing still hides it for the current page view.

**Closing only affects the narrow layout.** The desktop card does not push races down, so it has no close control and ignores a stored close.

**Wait for the sign-in state.** Render the card only once the auth store has finished loading.

**"More filters" for signed-out desktop visitors only.** It starts open when a date or "show past events" is already set, so an active filter is never hidden.

## Risks / Trade-offs

- [The card appears after the sign-in check and moves the list down] → It sits below the next race, so the first content does not move; check the mobile layout-shift score in Lighthouse.
- [Desktop visitors need one click for dates and past races] → The control is labelled, and opens by itself when one of them is active.
- [The "registration deadline alerts" benefit disappears from the calendar] → Accepted; the card makes one short promise.
