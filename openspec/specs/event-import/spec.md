# event-import Specification

## Purpose
Defines how admins and team managers review the races found in an uploaded file or image before importing them, starting with the Confirm Import list.

## Requirements

### Requirement: Confirm Import rows are readable
Every text element in a Confirm Import event row (title, dates, the Type and Location labels and values, and the Edit hint) SHALL have a contrast ratio of at least 4.5:1 against the row background.

#### Scenario: Reviewing an import
- **WHEN** an admin reaches Confirm Import after uploading a file with races
- **THEN** each row's title, dates, type, location and Edit hint are readable, with at least 4.5:1 contrast against the row

### Requirement: Confirm Import row layout
Each Confirm Import row SHALL show the race title first, its date or date range below it, and one line with the type and location below that, with an Edit hint on the right of the row. The same layout SHALL apply at every viewport width.

#### Scenario: Desktop
- **WHEN** the Confirm Import list is shown at 1280px
- **THEN** each row's date and its type and location line sit below the title, and the Edit hint sits at the right edge of the row

#### Scenario: Mobile
- **WHEN** the Confirm Import list is shown at 375px
- **THEN** each row uses the same order (title, date, type and location) and the Edit hint stays on the right

#### Scenario: Unknown location
- **WHEN** a race's location is not yet a known location
- **THEN** its type and location line still shows how that location will be resolved

### Requirement: Rows open the event for editing
Activating a Confirm Import row SHALL open that race in the event editor.

#### Scenario: Editing from the list
- **WHEN** the admin activates the second row in the Confirm Import list
- **THEN** the editor shows the second race

### Requirement: Existing events are detected before review
After a file is parsed, the import SHALL compare each parsed event with the existing events of the same team (public events when no team is chosen) and classify it as a certain duplicate, a doubtful match, or new, before the review step starts.

#### Scenario: Certain duplicate is left out
- **WHEN** a parsed event has the same date and the same normalised title as an existing event
- **THEN** it is not shown in the review, the existing event is not changed, and the review shows how many existing events were skipped

#### Scenario: Different title, same place and day
- **WHEN** a parsed event has the same date and a similar (not identical) title as an existing event, and the same location
- **THEN** it is treated as a certain duplicate

#### Scenario: Different formatting still matches
- **WHEN** a parsed event differs from an existing one only in case, accents, punctuation or noise words in the title, on the same date
- **THEN** it is treated as a certain duplicate

#### Scenario: New event
- **WHEN** a parsed event has no existing event within 3 days with a similar title or the same location, and no existing event in the same year with the same title (or the title repeats in the file, like weekly trainings)
- **THEN** it is reviewed and imported as a new event

#### Scenario: Existing event claimed by another parsed event
- **WHEN** an existing event is a certain duplicate of one parsed event
- **THEN** it is not offered as a candidate for another parsed event

#### Scenario: Other teams are ignored
- **WHEN** an event with the same title and date exists for another team
- **THEN** it does not count as a match

### Requirement: Doubtful matches are reviewed by the user
A parsed event that is probably but not certainly an existing event SHALL stay in the review with its candidate existing events shown, and the user SHALL choose to update the existing event, keep the existing event, or add it as a new event.

#### Scenario: Similar title, no known location
- **WHEN** a parsed event has the same date and a similar (not identical) title as an existing event, and no matching location
- **THEN** the review shows a "possible duplicate" panel with that existing event and the three choices

#### Scenario: Moved date
- **WHEN** a parsed event has a similar title as an existing event and a date up to 3 days away
- **THEN** the review shows a "possible duplicate" panel with that existing event and the three choices

#### Scenario: Same place, other day nearby
- **WHEN** a parsed event is at the same location as an existing event on a date up to 3 days away, with an unrelated title
- **THEN** the review shows a "possible duplicate" panel with that existing event and the three choices

#### Scenario: Same title, other date
- **WHEN** a parsed event has the same normalised title as an existing event on a date more than 3 days away in the same year, and that title appears only once in the file
- **THEN** the review shows the existing event as a candidate and asks for a choice

#### Scenario: Choice required
- **WHEN** a doubtful event has no choice yet
- **THEN** the user cannot continue to Confirm Import

#### Scenario: Update existing
- **WHEN** the user chooses to update the existing event and imports
- **THEN** that event is updated with the values the file provides (empty values and a missing location do not overwrite what is stored), its status and team are kept, and no new event is created

#### Scenario: Update outside the import's team
- **WHEN** an update targets an event that is not in the import's team (or not public, for an import without a team)
- **THEN** nothing is updated and the row is reported as an error

#### Scenario: One existing event, one update
- **WHEN** a parsed event has already been set to update an existing event
- **THEN** no other parsed event can choose to update that same event, and the import itself rejects a second row that targets it

#### Scenario: End date no longer valid after an update
- **WHEN** an update moves an event's start date past its stored end date and the file gives no end date
- **THEN** the stored end date is cleared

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
- **THEN** it returns to the review list with its previous values and choices, except that an update choice is cleared when another row has taken that existing event in the meantime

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
- **THEN** the message reports how many events were added, how many were updated, and how many existing events were skipped (certain duplicates and events where the user kept the existing one)

### Requirement: A failed import can be retried
Once the import has created a location, the system SHALL treat that location's text as matched to it, and SHALL NOT create it again when the import is retried.

#### Scenario: Retry after the second location fails
- **WHEN** two new locations are chosen, creating the second one fails, and the user imports again
- **THEN** only the second location is created and the events are linked to both locations

#### Scenario: Import aborts after a location was created
- **WHEN** a new location was created and the import then aborts with an error, which leaves the review open
- **THEN** the location choice shows a match with the created location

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

### Requirement: Edited locations are checked
The review SHALL offer a choice for an unknown location text typed in the editor, keeping the choices already made, and SHALL NOT keep an event linked to the location of its earlier text.

#### Scenario: Typing a new location
- **WHEN** the user changes an event's location to a name that matches no known location
- **THEN** the editor offers match / create / skip for that name, with skip selected

#### Scenario: Typing a known location
- **WHEN** the user changes an event's location to the name of a known location
- **THEN** no choice is offered

#### Scenario: Editing after an aborted import
- **WHEN** an aborted import had linked an event to a location and the user then changes its location text
- **THEN** the next import does not link the event to that earlier location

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

### Requirement: Skipped locations stay unlinked
The import SHALL NOT link an event to any location when the choice for its unknown location text is "Skip", also after an earlier import attempt had linked it.

#### Scenario: Skipped text contained in a new location
- **WHEN** the user skips `BMX Mol`, creates `BMX Mol Park` and imports
- **THEN** the event at `BMX Mol` is not linked to `BMX Mol Park`

#### Scenario: Skip after a failed attempt
- **WHEN** an import linked an event and then failed, and the user changes its choice to "Skip" and imports again
- **THEN** the event is saved without a location link

### Requirement: Imported race titles follow the house style
After matching against existing events, an import without a team SHALL rewrite each parsed title, except for training and coaching types, to the house style: series, round (European Cup and UCI World Cup only), place, and a 2-letter country code for international series. Belgian series keep their short name (TC, FC, CW, KVC, BK), international series are written out, the place comes from the event location when the title has none, dates are dropped, and a title from no known series keeps its own wording with the place added. The user can still edit the title in the review. The rules and their evals live in `src/shared/utils/event-title.ts` and `src/tests/event-title.test.ts`.

#### Scenario: Federation abbreviation
- **WHEN** a public import has an event `EC 9 - 10 Besançon (FRA)` at `Besançon (FRA)`
- **THEN** the review shows the title `European Cup Round 9/10 Besançon FR`

#### Scenario: Place from the location
- **WHEN** a public import has an event `Toyo Tires Topcompetitie BMX TC #1` at `Ranst`
- **THEN** the review shows the title `TC Ranst`

#### Scenario: Matching uses the source title
- **WHEN** a parsed title equals an existing event title on the same date before normalization
- **THEN** it is still detected as a duplicate

#### Scenario: Team imports and trainings keep their titles
- **WHEN** a file is imported for a team, or an event has a training or coaching type
- **THEN** its title is not rewritten

#### Scenario: Placeholder
- **WHEN** a title is a placeholder such as `Reservedatum TC`
- **THEN** it is left as it is, so the user can dismiss it in the review
