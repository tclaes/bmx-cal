## ADDED Requirements

### Requirement: A failed import can be retried
Once the import has created a location, the system SHALL treat that location's text as matched to it, and SHALL NOT create it again when the import is retried.

#### Scenario: Retry after the second location fails
- **WHEN** two new locations are chosen, creating the second one fails, and the user imports again
- **THEN** only the second location is created and the events are linked to both locations

#### Scenario: Import aborts after a location was created
- **WHEN** a new location was created and the import then aborts with an error, which leaves the review open
- **THEN** the location choice shows a match with the created location
