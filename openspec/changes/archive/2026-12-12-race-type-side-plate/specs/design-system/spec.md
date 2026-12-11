# Spec Delta

## ADDED Requirements

### Requirement: Race type side plate
The race type label SHALL be drawn as a BMX side plate: an outline with a flat top, a rear edge raked forward and round lower corners, a rim in the type's stripe colours, and the type code in Barlow Condensed 800 italic on the type's label colour. The plate SHALL keep its outline and rim at every size it is shown at, and an unknown type SHALL use the neutral plate.

#### Scenario: Known type
- **WHEN** a race of type World Cup is shown in the race list
- **THEN** its label is a white plate with a rainbow rim and the code WC

#### Scenario: Unknown type
- **WHEN** a race has a type without tokens, such as Training
- **THEN** a neutral grey plate with the first three letters is shown and nothing breaks

### Requirement: Type plate in filter chips
Each type filter chip SHALL show the race type plate, matching the label used in the race list, in the calendar filters and in My calendar.

#### Scenario: Known type
- **WHEN** a chip is shown for a known type such as World Cup
- **THEN** it shows the WC plate, without a dot and without repeating the code as text

#### Scenario: Other type
- **WHEN** a chip is shown for a type without its own plate colours, such as Training
- **THEN** it shows the neutral plate and the full type name

#### Scenario: Selection and accessibility
- **WHEN** a chip is selected
- **THEN** the selected state stays clearly visible, the chip keeps an accessible name (the code for a type with its own plate, such as "WC", with the full name in its tooltip; the full name for other types), and the touch target stays at least 44px
