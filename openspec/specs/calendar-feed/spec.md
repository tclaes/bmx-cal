# calendar-feed Specification

## Purpose
Offers the full public calendar as a subscribable iCal feed, so calendar apps stay up to date without a manual export or an account.

## Requirements

### Requirement: Public feed address
The system SHALL serve an iCal calendar named "BMX Kalender" at `https://bmxkalender.be/calendar.ics` to anyone, without an account or credentials.

#### Scenario: Anonymous request
- **WHEN** a calendar app requests the address without credentials
- **THEN** it receives a successful response with content type `text/calendar` in UTF-8
- **AND** the response is not the web app page

### Requirement: Feed content
The feed SHALL contain every public event (race, training and so on, as long as it belongs to no team) dated on or after 1 January of the previous year, including all later races, with Dutch added text.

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

### Requirement: Stable entries
Each race SHALL keep the same calendar entry identity in the feed for as long as the race exists, so a calendar app updates the entry instead of adding a second one.

#### Scenario: Race changes
- **WHEN** a race's title, date or location changes
- **THEN** the feed identifies it with the same entry identity as before

### Requirement: Complete feed
The feed SHALL contain every race in its period, however many there are, and MUST NOT be cut off silently.

#### Scenario: More races than one database page
- **WHEN** the period holds more than 1000 races
- **THEN** all of them are in the feed

### Requirement: Valid calendar text
The feed SHALL be valid iCalendar text: every line ends with CRLF, lines are at most 75 octets, and an entry's end is only given when it is later than its start.

#### Scenario: Timed race without an end time
- **WHEN** a single-day race has a start time and no end time
- **THEN** its entry has a start and no end

#### Scenario: Multi-day timed race without an end time
- **WHEN** a race has a start time, no end time and a later last day
- **THEN** its entry ends on the last day at the start time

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
