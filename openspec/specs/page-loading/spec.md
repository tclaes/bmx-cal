# page-loading Specification

## Purpose
Defines what a visitor's browser downloads to show a page, so the calendar appears quickly on phones and code, fonts and third-party scripts that a page does not need are not loaded up front.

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

### Requirement: Third-party scripts do not delay the first render
Google Analytics and AdSense scripts SHALL NOT be part of the page's initial HTML. They SHALL load only after the page has finished loading. The Consent Mode defaults SHALL still be set inline in the initial HTML, before any Google script runs.

#### Scenario: Visitor opens the calendar
- **WHEN** a visitor loads `/`
- **THEN** no Google Analytics or AdSense script is requested before the page's load event

#### Scenario: Consent defaults come first
- **WHEN** any Google script runs
- **THEN** the Consent Mode defaults (all storage denied) have already been set

### Requirement: Ads load only after ad consent
AdSense SHALL load only for signed-out visitors who have accepted ad cookies, and only when a page shows an ad slot. A visitor who rejected ad cookies, or has not chosen yet, and a signed-in user SHALL NOT download AdSense. AdSense SHALL NOT load on pages without an ad slot.

#### Scenario: Visitor has not chosen
- **WHEN** a visitor who has not answered the consent message loads a page
- **THEN** AdSense is not requested

#### Scenario: Visitor rejected
- **WHEN** a visitor who rejected non-essential cookies loads a page
- **THEN** AdSense is not requested

#### Scenario: Visitor accepts in the consent message
- **WHEN** a signed-out visitor accepts ad cookies while on `/` and ads are enabled
- **THEN** AdSense loads without a page reload

#### Scenario: Returning visitor who accepted
- **WHEN** a signed-out visitor who accepted ad cookies earlier loads `/` and ads are enabled
- **THEN** AdSense loads after the page has loaded

#### Scenario: Signed-in user who accepted
- **WHEN** a signed-in user who accepted ad cookies loads any page
- **THEN** AdSense is not requested

#### Scenario: Page without an ad slot
- **WHEN** a visitor who accepted ad cookies loads a page other than `/`
- **THEN** AdSense is not requested

### Requirement: Hashed assets are cached long-term
Build files whose names contain a content hash (SvelteKit's immutable folder, `/_app/immutable/`) SHALL be served with a cache lifetime of one year and marked immutable. HTML pages (prerendered pages and the `200.html` fallback), the service worker and `version.json` SHALL keep no-cache headers.

#### Scenario: Repeat visit
- **WHEN** a visitor returns after a deploy that changed no chunk
- **THEN** the browser reuses the cached `/_app/immutable/` files without revalidating them

#### Scenario: New release
- **WHEN** a visitor opens the site after a new release
- **THEN** the HTML page, the service worker and `version.json` are fetched fresh

### Requirement: CI guards the performance score
Every pull request SHALL run Lighthouse (mobile preset, median of three runs) against the built calendar page and fail when the performance score is below 90.

#### Scenario: A change slows down the first load
- **WHEN** a pull request makes the calendar's mobile performance score drop below 90
- **THEN** the Lighthouse CI check fails

### Requirement: Unknown addresses return 404
An address that is neither a prerendered page, a static file, a proxied feed nor an app route SHALL return a not-found page with HTTP status 404. Screens without publisher content SHALL carry `noindex`.

#### Scenario: Unknown address
- **WHEN** `/does-not-exist` is requested
- **THEN** the response status is 404 and the body is the not-found page

#### Scenario: App route
- **WHEN** `/login` or `/profile` is requested
- **THEN** the app starts as before

#### Scenario: New route without a redirect line
- **WHEN** a route that is not prerendered is added without a line in `static/_redirects`
- **THEN** the unit tests fail

### Requirement: Generated sitemap
`/sitemap.xml` SHALL be generated at build time and list every prerendered public content page, news article and race page, the last two with their last change date.

#### Scenario: New race page
- **WHEN** a race is prerendered in a build
- **THEN** its address appears in that build's sitemap
