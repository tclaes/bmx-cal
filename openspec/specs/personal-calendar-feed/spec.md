# personal-calendar-feed Specification

## Purpose

A private, per-user iCal feed of the races a signed-in user selected, at a secret address calendar apps can poll without signing in, which the user can reset (issue 185).

## Requirements

### Requirement: Private feed address
The system SHALL give each signed-in user who asks for it one private feed address of the form `https://bmxkalender.be/feed/<token>/calendar.ics`, where the token is random, at least 32 bytes of entropy, and unique. The address SHALL work without an account or credentials, so calendar apps can poll it.

#### Scenario: First request for the address
- **WHEN** a signed-in user without a feed address opens the subscribe block
- **THEN** an address with a new token is created for them and shown

#### Scenario: Same address on another device
- **WHEN** the user opens the subscribe block on another device
- **THEN** the same address is shown

#### Scenario: Calendar app polls
- **WHEN** a calendar app requests the address without credentials
- **THEN** it receives a successful response with content type `text/calendar` in UTF-8

### Requirement: Feed holds the user's selection
The feed SHALL contain exactly the events in the user's selection that are dated on or after 1 January of the previous year, with the same entry rules as the public feed: stable entry identities, valid iCal text, cancelled races kept with the cancelled prefix before the title, and all-day entries for races without a start time.

#### Scenario: Selected race
- **WHEN** the user has starred a race in the feed period
- **THEN** the feed contains it, and no race they did not star

#### Scenario: Selection changes
- **WHEN** the user stars or unstars a race and the feed is requested again after the cache period
- **THEN** the feed contains the race, or no longer contains it

#### Scenario: Changed race
- **WHEN** a selected race's date changes and the feed is requested again after the cache period
- **THEN** the feed shows the new date for the same calendar entry

#### Scenario: Empty selection
- **WHEN** the user has no selected races
- **THEN** the feed is a valid calendar without events

### Requirement: Feed in the user's language
The calendar name, description and cancelled prefix of the feed SHALL be in the user's language (nl, fr or en): the app language when the address was created or reset, updated whenever the user opens the subscribe block in another language. Titles, locations and descriptions of the races SHALL stay as stored.

#### Scenario: French user
- **WHEN** a user whose app language is French has a cancelled race in their selection
- **THEN** the feed's calendar name is French and that race's title starts with "ANNULÉ : "

#### Scenario: Language changed
- **WHEN** the user switches the app to English and opens the subscribe block
- **THEN** the feed requested after the cache period has its added text in English

### Requirement: Team events in the personal feed
A selected team event SHALL only be in the feed while the user is a member or manager of that team.

#### Scenario: User leaves the team
- **WHEN** a user who selected a team event is no longer in that team
- **THEN** the feed no longer contains that event

### Requirement: Reset the address
The user SHALL be able to reset their feed address. The reset SHALL replace the token, and the old address MUST stop working at once.

#### Scenario: Reset
- **WHEN** the user resets their address
- **THEN** a new address is shown and a request to the old address gets a 404 without a calendar

#### Scenario: Account deleted
- **WHEN** the user deletes their account
- **THEN** a request to their address gets a 404 without a calendar

### Requirement: Unknown address
A request with a token that does not exist SHALL get a 404 and MUST NOT reveal whether the token ever existed or whose it was.

#### Scenario: Guessed token
- **WHEN** someone requests an address with a token that does not exist
- **THEN** the response is a 404 with a short text and no calendar

### Requirement: Feed stays private
The feed MUST NOT contain another user's selection, and its responses SHALL be marked `Cache-Control: private` and `X-Robots-Tag: noindex`.

#### Scenario: Another user's races
- **WHEN** two users each have a selection
- **THEN** each address contains only its own user's races

#### Scenario: Caching
- **WHEN** the feed is served
- **THEN** the response says `Cache-Control: private` with a max age of at most 15 minutes, and `X-Robots-Tag: noindex`

### Requirement: Failure does not empty personal calendars
When the selection or the events cannot be read, the feed SHALL answer with a server error and MUST NOT return a calendar without those races.

#### Scenario: Database unavailable
- **WHEN** reading the user's events fails
- **THEN** the response has a 5xx status and contains no calendar

### Requirement: Personal feed behind a flag
The personal feed SHALL only be served while the `personal_calendar_feed` feature flag is on. While it is off, or the flag cannot be read, every feed address SHALL get a 404.

#### Scenario: Flag off
- **WHEN** the flag is off and a calendar app requests a valid address
- **THEN** the response is a 404 without a calendar
