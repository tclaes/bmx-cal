## ADDED Requirements

### Requirement: Save star position in the hero
The next race hero SHALL show the save star in its top-right corner at every width.

#### Scenario: Wide hero
- **WHEN** a signed-in user sees the hero on a wide screen
- **THEN** the star is in the top-right corner, level with the hero label
- **AND** the start-light does not overlap it

#### Scenario: Narrow hero
- **WHEN** a signed-in user sees the hero on a narrow screen
- **THEN** the star is in the top-right corner
