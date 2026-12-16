## ADDED Requirements

### Requirement: Subscribe to my calendar
While the `personal_calendar_feed` feature flag is on, the personal calendar page SHALL show signed-in users a "Subscribe to my calendar" block with a Google Calendar action, an Apple Calendar (webcal) action, a copy link action and a reset link action, in the selected language, and it SHALL say that the link is personal. Copying SHALL behave as in the public subscribe block, including the fallback field when copying fails. Every control SHALL have a touch target of at least 44px.

#### Scenario: Signed in, flag on
- **WHEN** a signed-in user opens the personal calendar page while the flag is on
- **THEN** the subscribe block for their own calendar is shown

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens the personal calendar page
- **THEN** no personal subscribe block is shown

#### Scenario: Flag off
- **WHEN** the flag is off
- **THEN** no personal subscribe block is shown and no feed address is created

### Requirement: Reset my calendar link
Resetting the personal feed address from the page SHALL ask for confirmation first, because it breaks the subscription on every device.

#### Scenario: Reset with confirmation
- **WHEN** the user taps reset link and confirms
- **THEN** the block shows the new address, and a translated message says that calendar apps subscribed to the old link must subscribe again

#### Scenario: Reset cancelled
- **WHEN** the user taps reset link and cancels
- **THEN** the address stays the same
