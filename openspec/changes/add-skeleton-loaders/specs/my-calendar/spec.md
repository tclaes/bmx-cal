## ADDED Requirements

### Requirement: Loading placeholders on My races
While My races loads, the page SHALL show race-row placeholders instead of a spinner. The saved calendars block SHALL show a placeholder on its first load and SHALL keep its current list while it reloads after a save or delete.

#### Scenario: Opening My races
- **WHEN** a signed-in user opens My races and the races take time to load
- **THEN** race-row placeholders are shown, then the races

#### Scenario: Saving a calendar
- **WHEN** the user saves a new calendar
- **THEN** the saved calendars list stays visible and the new calendar is added once the list has reloaded
