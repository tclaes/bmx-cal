# Spec Delta

## ADDED Requirements

### Requirement: Subscribe to the calendar
The calendar page SHALL offer every visitor, signed in or not and at every width, a control to subscribe to the full public calendar with Google Calendar, with Apple Calendar, or by copying the feed link. Its text SHALL say that calendar apps can take up to a day to show changes.

#### Scenario: Signed-out visitor on a phone
- **WHEN** a signed-out visitor opens the calendar on a screen narrower than 1024px
- **THEN** the subscribe control is shown below the race list

#### Scenario: Desktop
- **WHEN** the viewport is 1024px or wider
- **THEN** the subscribe control is shown in the sidebar below the filters and, when shown, the export action

#### Scenario: Filters are active
- **WHEN** filters are active and the user subscribes
- **THEN** the subscription is for the full public calendar, not the filtered list

#### Scenario: Copy link
- **WHEN** the user chooses to copy the link
- **THEN** `https://bmxkalender.be/calendar.ics` is on the clipboard and the control confirms it

#### Scenario: Clipboard unavailable
- **WHEN** the browser does not allow writing to the clipboard
- **THEN** the link is shown as selectable text
