## ADDED Requirements

### Requirement: Edited locations are checked
The review SHALL offer a choice for an unknown location text typed in the editor, keeping the choices already made, and SHALL NOT keep an event linked to the location of its earlier text.

#### Scenario: Typing a new location
- **WHEN** the user changes an event's location to a name that matches no known location
- **THEN** the editor offers match / create / skip for that name, with skip selected

#### Scenario: Typing a known location
- **WHEN** the user changes an event's location to the name of a known location
- **THEN** no choice is offered

#### Scenario: Locations that differ only in case
- **WHEN** one event has an unknown location `Dessel` and another has `dessel`, or the user changes only the capitals
- **THEN** both spellings show the same choice, in the editor and in Confirm Import

#### Scenario: Editing after an aborted import
- **WHEN** an aborted import had linked an event to a location and the user then changes its location text
- **THEN** the next import does not link the event to that earlier location
