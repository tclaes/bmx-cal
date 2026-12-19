## ADDED Requirements

### Requirement: Loading placeholder on the race page
When the race page has to load a race that is neither in the loaded list nor in the page's HTML, it SHALL show the back link and a placeholder in the shape of the race card instead of a spinner.

#### Scenario: Race opened from a link
- **WHEN** a visitor opens `/events/<id>` of a race that is not prerendered and the race takes time to load
- **THEN** the back link and a race-card placeholder are shown, then the race

#### Scenario: Race opened from the list
- **WHEN** the user taps a race in the loaded list
- **THEN** the race is shown at once, without a placeholder
