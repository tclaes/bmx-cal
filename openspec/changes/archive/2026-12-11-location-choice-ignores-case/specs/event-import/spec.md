## ADDED Requirements

### Requirement: Locations that differ only in case are one
The review SHALL treat unknown location texts that differ only in case as one location with one choice, using the first spelling among the events in the review for the new location until the user types another spelling in the editor.

#### Scenario: Same unknown location with different case
- **WHEN** a file has one race at `Dessel` and one at `dessel`, both unknown
- **THEN** both show the same choice in the editor and the same summary in Confirm Import

#### Scenario: Match not picked yet
- **WHEN** "Match existing" is chosen for `Dessel` without a location
- **THEN** the race at `dessel` is not counted as complete either

#### Scenario: Capitals corrected in the editor
- **WHEN** the user changes `dessel` to `Dessel` after choosing "Create new"
- **THEN** the choice is kept and the new location is named `Dessel`
