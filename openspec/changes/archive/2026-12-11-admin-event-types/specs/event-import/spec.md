## ADDED Requirements

### Requirement: Unknown types in a file import
The system SHALL ask what to do with an event type from a file that matches no available type, instead of using the first type.

#### Scenario: Create the type
- **WHEN** an admin chooses to create the unknown type and confirms the import
- **THEN** the type is created once and all rows with that type use it

#### Scenario: Map to an existing type
- **WHEN** the importer maps the unknown type to an existing one
- **THEN** the rows use the existing type and no type is created

#### Scenario: Import by a non-admin
- **WHEN** a team manager imports a file with an unknown type
- **THEN** they can pick an existing type but cannot create one

#### Scenario: Unresolved type
- **WHEN** an unknown type has not been resolved
- **THEN** the import cannot be confirmed

### Requirement: PDF and image analysis knows the current types
The analysis SHALL receive the types available for the import and MAY return a type name that is not among them, which then goes through the unknown-type review. When the caller sends no types (a page opened before this release), the analysis falls back to its built-in guidance.

#### Scenario: Type added by an admin
- **WHEN** an admin has added a type and a PDF mentions it
- **THEN** the analysis can return it and the review matches it to the new type
