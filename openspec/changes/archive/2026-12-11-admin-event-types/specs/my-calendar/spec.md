## MODIFIED Requirements

### Requirement: Race type presentation
Every race type shown on the personal calendar pages SHALL be presented with the Startlicht race type label or its token colour, so that a type looks the same here as on the public calendar. A built-in type that an admin has not customised SHALL keep its token look; any other type SHALL be drawn from the colour and short code stored with it, as on the public calendar.

#### Scenario: Same type, same look
- **WHEN** a European Cup race, whose type an admin has not customised, appears on the public calendar and on the personal calendar
- **THEN** both show the same blue EC label with the white stripe

#### Scenario: Type added by an admin
- **WHEN** a race has a type without a design token (for example Training)
- **THEN** it is shown with the colour and short code stored with that type and remains selectable
