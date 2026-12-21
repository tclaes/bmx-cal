## ADDED Requirements

### Requirement: Race pages are in the HTML
The race page of every public race dated from 12 months before the build onwards SHALL be prerendered at build time in Dutch, with its details, related content, title, meta description, canonical address and `schema.org/SportsEvent` structured data in the HTML. After the app starts, the race SHALL be loaded again so changes made after the build are shown; if that load fails, the built race SHALL stay readable. A race created after the build SHALL still open at its address through the app. A build that cannot read the races SHALL warn and continue without race pages.

#### Scenario: Crawler without JavaScript
- **WHEN** `/events/<id>` of a public upcoming race is requested with JavaScript disabled
- **THEN** the response contains the race title, date, location and the structured data

#### Scenario: Race added after the build
- **WHEN** a visitor opens the address of a race created after the last build
- **THEN** the app loads and shows the race

#### Scenario: Team or private race
- **WHEN** the site is built
- **THEN** no HTML is written for races the anon key cannot read

#### Scenario: Signed-in extras
- **WHEN** a signed-in user opens a prerendered race page
- **THEN** the save control and, where permitted, the edit action appear after the app has started, without layout shift of the race details

### Requirement: Related content on the race page
The race page SHALL show, below the race details: an explanation of the race type when there is one for it, the track with its address (when known), a map link and a link to the tracks page (when the place is known), up to five other upcoming public races at the same track, and up to five upcoming public races of the same type elsewhere. When the race has no description, the page SHALL show a generated summary sentence instead of an empty block.

#### Scenario: Race without description
- **WHEN** a race has an empty description
- **THEN** a sentence with its type, date and place is shown in its place

#### Scenario: Place not known yet
- **WHEN** the place of a race is not known yet
- **THEN** the track block is not shown and the summary names no place

#### Scenario: No other races at the track
- **WHEN** no other upcoming public race is at the same track
- **THEN** the "more at this track" block is not shown

### Requirement: Unknown race is not indexed
The not-found state of the race page SHALL tell search engines not to index the page.

#### Scenario: Unknown id
- **WHEN** `/events/<id>` is opened for an id that has no race
- **THEN** the not-found message is shown and the page carries `noindex`

## MODIFIED Requirements

### Requirement: Detail page metadata
The detail page SHALL set the document title to the race title and date, SHALL set a meta description and the canonical address, and SHALL be reachable by a shareable URL.

#### Scenario: Title
- **WHEN** the detail page is shown
- **THEN** the document title contains the race title and its date
