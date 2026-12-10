## ADDED Requirements

### Requirement: Short names do not match by containment
The import SHALL link a location text to a location with an equal name, ignoring case, whatever its length. It SHALL link a text to a location with a different name only when both have at least four characters and one contains the other. The review and the import SHALL use the same rule.

#### Scenario: Very short location name
- **WHEN** a location named `E` exists and a file has an event at `Dessel`
- **THEN** `Dessel` is offered as an unknown location and is not linked to `E`

#### Scenario: Short name in a longer text
- **WHEN** a location named `Mol` exists and a file has an event at `BMX Mol`
- **THEN** `BMX Mol` is offered as an unknown location

#### Scenario: Short name in full
- **WHEN** a location named `Mol` exists and a file has an event at `mol`
- **THEN** the event is linked to `Mol` and no choice is offered

#### Scenario: Long enough part
- **WHEN** a location named `Zolder` exists and a file has an event at `BMX Zolder`
- **THEN** the event is linked to `Zolder`
