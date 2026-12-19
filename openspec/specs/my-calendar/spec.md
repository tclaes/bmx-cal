# my-calendar Specification

## Purpose
The personal calendar pages where a visitor picks races, previews or saves a personal calendar and exports it, presented in the same visual language as the public calendar.

## Requirements

### Requirement: Race type presentation
Every race type shown on the personal calendar pages SHALL be presented with the Startlicht race type label or its token colour, so that a type looks the same here as on the public calendar. A built-in type that an admin has not customised SHALL keep its token look; any other type SHALL be drawn from the colour and short code stored with it, as on the public calendar.

#### Scenario: Same type, same look
- **WHEN** a European Cup race, whose type an admin has not customised, appears on the public calendar and on the personal calendar
- **THEN** both show the same blue EC label with the white stripe

#### Scenario: Type added by an admin
- **WHEN** a race has a type without a design token (for example Training)
- **THEN** it is shown with the colour and short code stored with that type and remains selectable

### Requirement: Select by type
The page SHALL offer one chip per race type with the number of races of that type. A chip SHALL show whether all, some or none of its races are selected, and tapping it SHALL select all races of that type, or deselect them when all are already selected.

#### Scenario: Select all of a type
- **WHEN** the user taps the CV chip while no CV race is selected
- **THEN** all CV races become selected and the chip shows as fully selected

#### Scenario: Partly selected
- **WHEN** some but not all CV races are selected
- **THEN** the CV chip shows a partly selected state

#### Scenario: Deselect all of a type
- **WHEN** the user taps the CV chip while all CV races are selected
- **THEN** all CV races are deselected

### Requirement: Saved calendars and export
The page SHALL let a signed-in user export the selection to an iCal file and save it as a named calendar, and SHALL list saved calendars. The save dialog and the saved calendars list SHALL follow the dark theme tokens and have touch targets of at least 44px. Loading a saved calendar SHALL replace the selection as one change: if it fails, this device keeps its previous selection and the account is put back to what it held (best effort). The exception is an account change during the replace: then no further writes SHALL be sent to the previous account, which can stay cleared or partly replaced until it signs in again, no rollback SHALL run for it, and this device SHALL keep its selection.

#### Scenario: Export
- **WHEN** the user exports with at least one race selected
- **THEN** an iCal file with the selected races is downloaded

#### Scenario: Export without selection
- **WHEN** the user exports with no race selected
- **THEN** an error asks to select at least one race and no file is downloaded

#### Scenario: Load a saved calendar
- **WHEN** the user loads a saved calendar
- **THEN** the selection becomes exactly that calendar's races

#### Scenario: Loading a saved calendar fails
- **WHEN** loading a saved calendar fails part-way
- **THEN** the previous selection is kept on this device, the account is put back to what it held before, and a translated error says so

#### Scenario: Putting the account back also fails
- **WHEN** loading a saved calendar fails part-way and putting the account back fails too
- **THEN** this device keeps its previous selection and the account can be left partly replaced; the next load of the page shows what the account holds

#### Scenario: Saved calendar cannot be read
- **WHEN** reading the saved calendar's races fails
- **THEN** nothing changes and the same translated error is shown

### Requirement: Selection list
Every visitor on the personal calendar route SHALL see all upcoming races as rows with date, type label, title and location, each with a select control (a star) that adds or removes the race from their selection. A signed-out visitor's selection SHALL be kept on their device and a signed-in user's SHALL be synced to their account.

#### Scenario: Signed-out visitor selects
- **WHEN** a signed-out visitor taps the select control on a row
- **THEN** the race is selected on this device and the selected count increases

#### Scenario: Selection from the calendar
- **WHEN** a signed-out visitor saved races on the public calendar and opens the personal calendar route
- **THEN** those races are shown as selected

### Requirement: Selection bar and actions
When at least one race is selected, the page SHALL show one selection bar with the number of selected races and a control to clear the selection, followed by the actions. For signed-in users the actions SHALL be an accent export action and an outlined "save calendar" action of equal height and width, stacked at full width on narrow screens and side by side on wide screens. The "save calendar" action SHALL NOT be shown to signed-out visitors.

The bar SHALL be a single card on every screen width. The count and the clear control form the top row and the actions sit in a row below it. Every row SHALL be inside the card's inner padding, which SHALL be the same on all four sides (the medium spacing token, 16px), so no control or its touch target reaches into that padding. On wide screens the signed-in actions keep the width of their content instead of stretching across the card.

#### Scenario: Signed-in with a selection
- **WHEN** a signed-in user has 23 races selected
- **THEN** the bar shows "23 selected" with a clear control and an accent export action and an outlined "save calendar" action of equal size

#### Scenario: Nothing selected
- **WHEN** no race is selected
- **THEN** the selection bar and the actions are not shown

#### Scenario: Touch targets
- **WHEN** the bar is shown
- **THEN** every control in it has a touch target of at least 44px

#### Scenario: Even padding on wide screens
- **WHEN** a signed-in user with races selected views the page at 768px wide or more
- **THEN** the count row is on top, the "save calendar" and export actions sit side by side below it at the width of their content and aligned to the start, the gap to the card's left and bottom edges equals the card's top padding, and the gap to the right edge is at least that padding

#### Scenario: Even padding on narrow screens
- **WHEN** a signed-in user with races selected views the page below 768px wide
- **THEN** the count row and both actions, stacked at full width, sit inside one card with the same inner padding on all sides

#### Scenario: Signed-out layout
- **WHEN** a signed-out visitor with races selected views the page at any width
- **THEN** the reason text, the create-account action and the sign-in link sit below the count row inside the same padded card

### Requirement: Account required to export and save
A signed-out visitor SHALL NOT be able to export the selection or save a calendar. In place of those actions the page SHALL show an accent action that leads to creating an account and a link to sign in.

#### Scenario: Signed-out with a selection
- **WHEN** a signed-out visitor has races selected
- **THEN** the bar shows the count and the clear control, and a "create an account to export" action and a sign-in link instead of export and save

#### Scenario: Create an account
- **WHEN** the visitor taps the create-account action
- **THEN** the registration page opens

#### Scenario: Selection survives signing up
- **WHEN** a visitor selected races while signed out and then signs in or creates an account
- **THEN** those races join the account's selection instead of being replaced by it

#### Scenario: Readable action
- **WHEN** the create-account action is shown
- **THEN** its text meets AA contrast against its background on the dark theme and its touch target is at least 44px

### Requirement: Clear selection with undo
Clearing the selection SHALL remove all selected races at once without a confirmation dialog and SHALL show a message with the number of cleared races and an undo action for 6 seconds. Undo SHALL restore exactly the cleared selection. If clearing or restoring fails, the page SHALL show a translated error; a failed restore SHALL offer the same undo again for another 6 seconds so the user can retry within that window.

#### Scenario: Clear and undo
- **WHEN** the user clears 23 selected races and taps undo within 6 seconds
- **THEN** the same 23 races are selected again and the message disappears

#### Scenario: Selection changed meanwhile
- **WHEN** the user picks another race during the 6 seconds and then taps undo
- **THEN** the selection is exactly the one from before clearing

#### Scenario: Keyboard focus
- **WHEN** the selection is cleared
- **THEN** keyboard focus moves to the undo action

#### Scenario: Focus after undo
- **WHEN** the user taps undo and the races are restored
- **THEN** keyboard focus moves to the clear control

#### Scenario: Undo expires
- **WHEN** 6 seconds pass without undo
- **THEN** the message disappears and the selection stays empty

#### Scenario: Clearing fails
- **WHEN** the account rejects clearing the selection
- **THEN** the selection is unchanged on this device and in the account, a translated error is shown and no undo message appears

#### Scenario: Account switches while clearing
- **WHEN** another account signs in (or the user signs out) while a clear is being applied to the previous account
- **THEN** the previous account may already be cleared, but this device, which now belongs to the new account, is left unchanged

#### Scenario: Restoring fails
- **WHEN** the user taps undo and restoring the races fails
- **THEN** a translated error asks to try again, the undo message with the same count is shown again for 6 seconds with keyboard focus on it, and tapping undo again restores exactly the cleared selection

#### Scenario: Cleared again during undo
- **WHEN** the user clears the selection again while an undo is still being applied
- **THEN** the newer clear wins and the earlier cleared races are not added back

#### Scenario: Newer clear fails during undo
- **WHEN** the user clears again while an undo is still being applied and that clear fails
- **THEN** the failed clear does not cancel the undo, which still restores the cleared races

#### Scenario: Account rejects a change
- **WHEN** the account rejects saving or removing a race (on select, deselect, clear or undo, from My Events, the race list or a race's detail page)
- **THEN** this device keeps showing what the account has and a translated error is shown above the races, which stay visible

### Requirement: Notification settings hint
My calendar SHALL NOT show the deadline notification settings and SHALL make no push subscription calls. While the `notifications` feature flag is on, a signed-in user SHALL see one line that links to the profile page, where the settings are.

#### Scenario: Flag on, signed in
- **WHEN** the flag is on and a signed-in user opens My calendar
- **THEN** the page shows a link to the profile page and no notification settings

#### Scenario: Flag off or signed out
- **WHEN** the flag is off, or the visitor is signed out
- **THEN** no hint is shown

### Requirement: Subscribe to my calendar
While the `personal_calendar_feed` feature flag is on, the personal calendar page SHALL show signed-in users a "Subscribe to my calendar" block with a Google Calendar action, an Apple Calendar (webcal) action, a copy link action and a reset link action, in the selected language, and it SHALL say that the link is personal. Copying SHALL behave as in the public subscribe block, including the fallback field when copying fails. Every control SHALL have a touch target of at least 44px.

#### Scenario: Signed in, flag on
- **WHEN** a signed-in user opens the personal calendar page while the flag is on
- **THEN** the subscribe block for their own calendar is shown

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens the personal calendar page
- **THEN** no personal subscribe block is shown

#### Scenario: Flag off
- **WHEN** the flag is off
- **THEN** no personal subscribe block is shown and no feed address is created

### Requirement: Reset my calendar link
Resetting the personal feed address from the page SHALL ask for confirmation first, because it breaks the subscription on every device.

#### Scenario: Reset with confirmation
- **WHEN** the user taps reset link and confirms
- **THEN** the block shows the new address, and a translated message says that calendar apps subscribed to the old link must subscribe again

#### Scenario: Reset cancelled
- **WHEN** the user taps reset link and cancels
- **THEN** the address stays the same

### Requirement: Loading placeholders on My races
While My races loads, the page SHALL show race-row placeholders instead of a spinner. The saved calendars section SHALL always be shown for a signed-in user: with a placeholder on its first load, then the saved calendars, a translated text that there are none yet (only when the read succeeded and returned none), or a translated error when the first read fails. It SHALL keep its current list while it reloads after a save or delete, and when that reload fails.

#### Scenario: Opening My races
- **WHEN** a signed-in user opens My races and the races take time to load
- **THEN** race-row placeholders are shown, then the races

#### Scenario: Saving a calendar
- **WHEN** the user saves a new calendar
- **THEN** the saved calendars list stays visible and the new calendar is added once the list has reloaded

#### Scenario: No saved calendars
- **WHEN** a signed-in user without saved calendars opens My races
- **THEN** the saved calendars section shows a placeholder while loading, then a text that there are no saved calendars yet, in the same place

#### Scenario: Saved calendars cannot be read
- **WHEN** the first read of the saved calendars fails
- **THEN** the section shows a translated error, not the text that there are none

#### Scenario: Reload fails
- **WHEN** the list reloads after a save and the reload fails
- **THEN** the calendars already shown stay visible
