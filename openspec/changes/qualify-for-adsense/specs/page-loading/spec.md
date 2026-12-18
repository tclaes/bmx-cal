## ADDED Requirements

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

### Requirement: Baked HTML stays fresh
Production SHALL be rebuilt from `master` once a day, so race lists and race pages in the HTML are at most one day old. The rebuild SHALL NOT merge, tag or change any branch.

#### Scenario: Daily rebuild
- **WHEN** the scheduled workflow runs
- **THEN** Netlify builds and publishes the current `master`

### Requirement: Generated sitemap
`/sitemap.xml` SHALL be generated at build time and list every prerendered public page, including every prerendered race page with its last change date.

#### Scenario: New race page
- **WHEN** a race is prerendered in a build
- **THEN** its address appears in that build's sitemap
