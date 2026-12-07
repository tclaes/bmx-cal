# Spec Delta

## ADDED Requirements

### Requirement: Menu toggle button
The menu toggle SHALL be a native button that reports whether the menu it controls is open (`aria-expanded`), names that menu (`aria-controls`), has an accessible name, and has a touch target of at least 44px. It SHALL show three bars when closed and a cross when open.

#### Scenario: Closed
- **WHEN** the menu is closed
- **THEN** the button has `aria-expanded="false"` and shows three bars

#### Scenario: Opened
- **WHEN** the user activates the button
- **THEN** it reports the toggle to its parent, `aria-expanded` becomes `"true"`, and the bars animate into a cross

#### Scenario: Reduced motion
- **WHEN** the user prefers reduced motion
- **THEN** the bars change state without animating
