# Spec Delta

## ADDED Requirements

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
