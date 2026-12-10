# Spec Delta

## MODIFIED Requirements

### Requirement: Responsive layout
On desktop (1024px and wider) the filters SHALL be shown in a sidebar next to the hero and list; on smaller screens the filters SHALL be reachable from a collapsible control above the list. All interactive elements on the page SHALL have a touch target of at least 44px.

#### Scenario: Desktop
- **WHEN** the viewport is 1024px or wider and the user is signed in
- **THEN** the filters appear in a right-hand sidebar, followed by the export action

#### Scenario: Desktop, signed out
- **WHEN** the viewport is 1024px or wider and the visitor is not signed in
- **THEN** the right-hand sidebar shows the account call-to-action followed by the filters

#### Scenario: Mobile
- **WHEN** the viewport is narrower than 768px
- **THEN** the filters are collapsed behind a control and the list uses the full width

## ADDED Requirements

### Requirement: Account call-to-action placement
The account call-to-action SHALL be a compact card with a headline, a short text, a create-account action and a sign-in link, shown at every width to signed-out visitors only. It SHALL NOT appear before the sign-in state is known.

#### Scenario: Below desktop width
- **WHEN** a signed-out visitor opens the calendar on a screen narrower than 1024px
- **THEN** the card is shown directly below the next race

#### Scenario: Below desktop width without a next race
- **WHEN** no upcoming race matches the filters on a screen narrower than 1024px
- **THEN** the card is shown above the list content or empty state

#### Scenario: Desktop
- **WHEN** a signed-out visitor opens the calendar on a screen 1024px or wider
- **THEN** the card is at the top of the sidebar and has no close control

#### Scenario: Signed-in user opens the page
- **WHEN** a signed-in user opens the calendar
- **THEN** the card is never shown, also while the sign-in state is loading

### Requirement: Closing the account call-to-action
Below 1024px the visitor SHALL be able to close the card. It SHALL then stay hidden on that device for 30 days.

#### Scenario: Close
- **WHEN** the visitor closes the card
- **THEN** it disappears at once and is not shown below 1024px on a later visit within 30 days

#### Scenario: After 30 days
- **WHEN** the visitor returns more than 30 days after closing the card
- **THEN** the card is shown again

#### Scenario: Storage unavailable
- **WHEN** the browser does not allow storing the choice
- **THEN** closing hides the card for the current visit and the page keeps working

### Requirement: Secondary filters for signed-out visitors
On screens 1024px and wider, signed-out visitors SHALL see the search and race type filters directly, with the date range and "show past events" behind a "More filters" control. Signed-in users SHALL see all filters directly.

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens the calendar on desktop with no date or past-events filter set
- **THEN** the date range and "show past events" are hidden until the visitor opens "More filters"

#### Scenario: Active secondary filter
- **WHEN** a date or "show past events" is set
- **THEN** the secondary filters are shown

#### Scenario: Signing in
- **WHEN** the visitor signs in
- **THEN** all filters are shown without a reload
