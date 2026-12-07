# Spec Delta

## MODIFIED Requirements

### Requirement: Event detail page
The application SHALL provide a page at `/events/:id` that shows one race with its title, type label, date or date range, start and end time, location (linking to a map), description, registration state with opening date, deadline and registration button, and the livestream link while the race is ongoing. When the user opens several races in a row, the page SHALL show the race requested last, whatever order the requests finish in.

#### Scenario: Open from the list
- **WHEN** the user taps a race row or the hero title
- **THEN** the detail page for that race opens and the browser back button returns to the list with its filters kept

#### Scenario: Open directly
- **WHEN** the user opens `/events/:id` without having visited the list first
- **THEN** the race is loaded and shown

#### Scenario: Unknown race
- **WHEN** no race exists for the id
- **THEN** a not-found message with a link back to the calendar is shown

#### Scenario: Older load finishes last
- **WHEN** the user opens race A, then race B, and A's request finishes after B's
- **THEN** race B stays shown

#### Scenario: Same race requested again
- **WHEN** the user opens race A, then B, then A again, and an earlier request finishes last
- **THEN** the result of the latest request for A is shown
