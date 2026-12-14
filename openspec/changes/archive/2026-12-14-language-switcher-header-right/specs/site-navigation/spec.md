## MODIFIED Requirements

### Requirement: Mobile menu fits within the viewport
When the mobile menu is open, it SHALL fit in the viewport space below the navigation bar and SHALL scroll on its own when its items do not fit, so every menu item stays reachable.

#### Scenario: Opening the menu on a short screen
- **WHEN** a user opens the mobile menu on a viewport too short to show all menu items, after scrolling down the page
- **THEN** the user can scroll within the menu to reach and activate its last item

#### Scenario: Menu fits without scrolling
- **WHEN** a user opens the mobile menu on a viewport tall enough to show all menu items
- **THEN** all menu items are visible without scrolling
