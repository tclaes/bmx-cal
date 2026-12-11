# event-types Specification

## Purpose
Defines how admins add and edit event types (name, color, short code), for public types and for team types, including the rule that a team may have several types and that names are unique per team.

## Requirements

### Requirement: Admin manages event types
The system SHALL let an admin add an event type and change the name, color and short code of an existing one, for public types and for team types. A team MAY have several types.

#### Scenario: Add a type
- **WHEN** an admin saves a new type with a name, color and short code
- **THEN** it can be chosen in the event editor, the calendar filters and the import review

#### Scenario: Add a second team type
- **WHEN** an admin adds a type for a team that already has one
- **THEN** both types are saved and the team's managers can choose either

#### Scenario: Change a type
- **WHEN** an admin changes the name, color or short code of a type
- **THEN** all events of that type show the new values

#### Scenario: Duplicate name
- **WHEN** an admin saves a name that already exists for the same team (or among public types), ignoring case
- **THEN** the type is not saved and the admin sees why

#### Scenario: Not an admin
- **WHEN** a team manager or visitor opens the dashboard
- **THEN** the event types panel is not available

### Requirement: Short code
Each event type SHALL have a short code of at most 4 characters. The existing types SHALL keep the codes they show today.

#### Scenario: Existing types after migration
- **WHEN** the migration has run
- **THEN** "European Cup" has code EC and every other existing type has a non-empty code
