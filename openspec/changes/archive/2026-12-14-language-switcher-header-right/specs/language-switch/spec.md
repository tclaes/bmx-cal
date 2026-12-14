## RENAMED Requirements

- FROM: `### Requirement: Available in the bar and in the mobile menu`
- TO: `### Requirement: Shown at the right of the navigation bar`

## MODIFIED Requirements

### Requirement: Shown at the right of the navigation bar
The language select SHALL be shown in the navigation bar at every viewport width, as its rightmost element and outside the list of navigation links. Below 1024px it SHALL sit in the bar next to the menu toggle, and the mobile menu SHALL NOT contain a language select. There SHALL be exactly one language select on the page.

#### Scenario: Desktop
- **WHEN** the navigation bar is shown at 1024px or 1280px, with a signed-in admin seeing every link
- **THEN** it contains exactly one language select, to the right of every navigation link and the sign-out link, fully inside the bar, vertically centred with the links and no taller than them

#### Scenario: Mobile bar
- **WHEN** a page loads at 375px
- **THEN** the language select is visible in the bar to the left of the menu toggle, with a touch target of at least 44px, and changing it switches the language without opening the menu

#### Scenario: Mobile menu
- **WHEN** the user opens the mobile menu at 375px
- **THEN** the menu contains no language select
