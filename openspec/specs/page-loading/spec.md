# page-loading Specification

## Purpose
Defines what a visitor's browser downloads to show a page, so the calendar appears quickly on phones and code or fonts that a page does not need are not loaded up front.

## Requirements

### Requirement: File parsers load only for an import
The spreadsheet and CSV parsing code SHALL be downloaded only when a user imports a file, and only for the type of file being imported.

#### Scenario: Visitor opens the calendar
- **WHEN** a visitor loads `/`
- **THEN** no xlsx or papaparse code is requested

#### Scenario: Admin imports a CSV file
- **WHEN** an admin picks a `.csv` file in the event import
- **THEN** the CSV parser loads, the events are parsed as before, and no xlsx code is requested

#### Scenario: Admin imports an Excel file
- **WHEN** an admin picks an `.xlsx` file in the event import
- **THEN** the Excel parser loads and the events are parsed as before

### Requirement: Page code loads when the page is opened
Each page other than the calendar SHALL have its code downloaded when that page is first opened, not with the initial load of the app. The calendar page SHALL be part of the initial load.

#### Scenario: Visitor opens the calendar
- **WHEN** a visitor loads `/`
- **THEN** the code for the admin, team-manager, profile, guide, news and legal pages is not requested

#### Scenario: Visitor navigates to another page
- **WHEN** a visitor on the calendar opens `/faq`
- **THEN** the FAQ page's code is requested and the FAQ page is shown with its title and description set as before

#### Scenario: Protected page falls back to sign-in
- **WHEN** a signed-out visitor opens `/profile`
- **THEN** the sign-in page is shown as before

#### Scenario: Public page with sign-in-only sections
- **WHEN** a signed-out visitor opens `/my-events`
- **THEN** the My calendar page itself is shown, and the sections that need a signed-in user stay hidden

### Requirement: Fonts load from the site itself
The Barlow and Barlow Condensed fonts SHALL be served from the site's own origin, and the page SHALL NOT wait for a third-party font stylesheet before rendering. Text SHALL stay visible in a fallback font while the web fonts load.

#### Scenario: First load of any page
- **WHEN** a visitor loads any page
- **THEN** no request is made to `fonts.googleapis.com` or `fonts.gstatic.com`, and text renders in the fallback font until Barlow has loaded
