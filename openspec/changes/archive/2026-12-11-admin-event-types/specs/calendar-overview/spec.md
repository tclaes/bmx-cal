## ADDED Requirements

### Requirement: Type label follows the database
The type label SHALL use the color and short code stored on the event type, except for a built-in type that has had neither its color nor its short code changed, which keeps its design tokens. Text SHALL stay readable on any chosen color.

#### Scenario: New type on the calendar
- **WHEN** an event has a type added by an admin
- **THEN** its label uses that type's color and short code, not the grey "unknown" style

#### Scenario: Built-in type not edited
- **WHEN** a built-in type has had neither its color nor its short code changed by an admin
- **THEN** its label keeps today's design-token look

#### Scenario: Light chosen color
- **WHEN** an admin picks a light color
- **THEN** the label text is dark and has contrast of at least 4.5:1
