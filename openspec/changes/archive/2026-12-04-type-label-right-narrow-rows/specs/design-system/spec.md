# Spec Delta

## ADDED Requirements

### Requirement: Type label placement in the race row
On a narrow race row the type label SHALL sit in the top-right corner of the row, directly left of the save star when the row has one, and the date column SHALL show only the day and month. The title SHALL wrap before the label and star and never overlap them. On a wide race row the type label SHALL keep its own column.

#### Scenario: Narrow row with a save star
- **WHEN** a race row with a save star is shown on a narrow screen
- **THEN** the type label sits directly left of the star in the top-right corner and nothing is shown under the date

#### Scenario: Narrow row without a save star
- **WHEN** a race row without a save star is shown on a narrow screen
- **THEN** the type label sits alone in the top-right corner

#### Scenario: Long title
- **WHEN** a race title is long enough to wrap on a narrow row
- **THEN** it wraps before the type label and star and does not overlap them

#### Scenario: Wide row
- **WHEN** a race row is wide (desktop list)
- **THEN** the type label keeps its own column between the registration state and the action
