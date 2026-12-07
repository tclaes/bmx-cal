# Spec Delta

## ADDED Requirements

### Requirement: Mobile menu closes predictably
The mobile menu SHALL close when the user presses Escape, follows a link in it, or widens the viewport to the desktop layout (1024px or wider). When it closes, the menu toggle SHALL report `aria-expanded="false"`.

#### Scenario: Escape
- **WHEN** the mobile menu is open and the user presses Escape
- **THEN** the menu closes and the toggle reports `aria-expanded="false"`

#### Scenario: Following a link
- **WHEN** the user activates a link in the mobile menu
- **THEN** the app navigates to that page and the menu closes

#### Scenario: Widening to the desktop layout
- **WHEN** the mobile menu is open and the viewport is widened to 1024px or more
- **THEN** the menu closes and the desktop navigation links are shown
