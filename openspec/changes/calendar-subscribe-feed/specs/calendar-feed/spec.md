# Spec Delta

## Purpose

Offers the full public race calendar as a subscribable iCal feed, so calendar apps stay up to date without a manual export or an account.

## ADDED Requirements

### Requirement: Public feed address
The system SHALL serve an iCal calendar named "BMX Kalender" at `https://bmxkalender.be/calendar.ics` to anyone, without an account or credentials.

#### Scenario: Anonymous request
- **WHEN** a calendar app requests the address without credentials
- **THEN** it receives a successful response with content type `text/calendar` in UTF-8
- **AND** the response is not the web app page

### Requirement: Feed content
The feed SHALL contain every public race dated on or after 1 January of the previous year, including all later races, with Dutch added text.

#### Scenario: Period
- **WHEN** the feed is requested in 2027
- **THEN** it contains the public races dated from 1 January 2026 onwards and none dated earlier

#### Scenario: Changed race
- **WHEN** the date of a race changes and the feed is requested again after the cache period of at most one hour
- **THEN** the feed shows the new date for the same calendar entry

#### Scenario: Race details
- **WHEN** a race has a location, a description and a type
- **THEN** its entry has the title, date, location and description, with the type on a separate line after a blank line

#### Scenario: Race without a start time
- **WHEN** a race has no start time
- **THEN** its entry is an all-day event that covers the first through the last day of the race

### Requirement: Team events stay private
The feed MUST NOT contain events that belong to a team.

#### Scenario: Team event exists
- **WHEN** a team has an event in the feed period
- **THEN** the feed does not contain it

### Requirement: Cancelled races
Cancelled races SHALL stay in the feed with "AFGELAST: " before the title.

#### Scenario: Race is cancelled
- **WHEN** a race in the feed is cancelled
- **THEN** its entry remains and its title starts with "AFGELAST: "

### Requirement: Failure does not empty calendars
When the races cannot be read, the feed SHALL answer with a server error and MUST NOT return a calendar without those races.

#### Scenario: Database unavailable
- **WHEN** reading the races fails
- **THEN** the response has a 5xx status and contains no calendar
