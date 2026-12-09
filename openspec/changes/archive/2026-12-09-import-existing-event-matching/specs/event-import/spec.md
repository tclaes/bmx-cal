# Spec Delta

## ADDED Requirements

### Requirement: Existing events are detected before review
After a file is parsed, the import SHALL compare each parsed event with the existing events of the same team (public events when no team is chosen) and classify it as a certain duplicate, a doubtful match, or new, before the review step starts.

#### Scenario: Certain duplicate is left out
- **WHEN** a parsed event has the same date and the same normalised title as an existing event
- **THEN** it is not shown in the review, the existing event is not changed, and the review shows how many existing events were skipped

#### Scenario: Different formatting still matches
- **WHEN** a parsed event differs from an existing one only in case, accents, punctuation or noise words in the title, on the same date
- **THEN** it is treated as a certain duplicate

#### Scenario: New event
- **WHEN** a parsed event has no existing event within 3 days with a similar title or the same location, and no existing event with the same title
- **THEN** it is reviewed and imported as a new event

#### Scenario: Other teams are ignored
- **WHEN** an event with the same title and date exists for another team
- **THEN** it does not count as a match

### Requirement: Doubtful matches are reviewed by the user
A parsed event that is probably but not certainly an existing event SHALL stay in the review with its candidate existing events shown, and the user SHALL choose to update the existing event, keep the existing event, or add it as a new event.

#### Scenario: Moved date
- **WHEN** a parsed event has a similar title as an existing event and a date up to 3 days away
- **THEN** the review shows a "possible duplicate" panel with that existing event and the three choices

#### Scenario: Same title, other date
- **WHEN** a parsed event has the same normalised title as an existing event on a date more than 3 days away
- **THEN** the review shows the existing event as a candidate and asks for a choice

#### Scenario: Choice required
- **WHEN** a doubtful event has no choice yet
- **THEN** the user cannot continue to Confirm Import

#### Scenario: Update existing
- **WHEN** the user chooses to update the existing event and imports
- **THEN** that event is updated with the parsed values and no new event is created

#### Scenario: Keep existing
- **WHEN** the user chooses to keep the existing event
- **THEN** the parsed event is not imported and the existing event is unchanged

#### Scenario: Add as new
- **WHEN** the user chooses to add it as a new event
- **THEN** a new event is created and the existing one is unchanged

### Requirement: Parsed events can be dismissed
During review the user SHALL be able to dismiss any parsed event so it is not imported, and restore a dismissed event until the import runs.

#### Scenario: Dismiss from the edit step
- **WHEN** the user dismisses the event being edited
- **THEN** it leaves the list and the progress count and is not imported

#### Scenario: Dismiss from the confirm list
- **WHEN** the user dismisses a row in Confirm Import
- **THEN** the row is collapsed into a Dismissed list and the import count drops by one

#### Scenario: Restore
- **WHEN** the user restores a dismissed event
- **THEN** it returns to the review list with its previous values and choices

#### Scenario: Everything dismissed
- **WHEN** no events remain after dismissing
- **THEN** the review returns to the upload state without importing anything

### Requirement: Import never overwrites implicitly
The import SHALL create events and SHALL update an existing event only when the user explicitly chose to update that event in the review.

#### Scenario: Re-uploading the same file
- **WHEN** a file whose events all exist is uploaded again
- **THEN** every event is reported as skipped, nothing is created or updated, and the user is told no events are left to import

#### Scenario: Result message
- **WHEN** an import finishes
- **THEN** the message reports how many events were added and how many were updated
