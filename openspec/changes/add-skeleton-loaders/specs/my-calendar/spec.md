## ADDED Requirements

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
