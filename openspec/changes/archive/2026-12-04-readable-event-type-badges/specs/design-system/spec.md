# Spec Delta

## ADDED Requirements

### Requirement: Event-type badge
The application SHALL render an event type's name in a shared event-type badge whose text uses a token text colour, so it meets WCAG AA contrast (4.5:1) whatever the event type's `color_code`. The event type colour SHALL appear only as a non-text accent (a dot), and a missing colour SHALL fall back to a neutral dot.

#### Scenario: Light event type colour
- **WHEN** a badge renders for an event type with a light `color_code` such as `#FFD700`
- **THEN** the name is drawn in `--color-text-primary` and axe reports no `color-contrast` violation for it

#### Scenario: Type colour shown as accent
- **WHEN** a badge renders for an event type with a `color_code`
- **THEN** its dot has that colour and its text does not

#### Scenario: Event type without a colour
- **WHEN** a badge renders for an event type with no `color_code`
- **THEN** the dot uses a neutral token colour and the name still shows

#### Scenario: Both pages use the shared badge
- **WHEN** the team-manager event form or the admin event list shows an event type
- **THEN** it uses the shared badge, and neither page sets the badge colours inline
