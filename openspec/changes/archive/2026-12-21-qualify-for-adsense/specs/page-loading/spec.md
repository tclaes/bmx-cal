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

### Requirement: Generated sitemap
`/sitemap.xml` SHALL be generated at build time and list every prerendered public content page, news article and race page, the last two with their last change date.

#### Scenario: New race page
- **WHEN** a race is prerendered in a build
- **THEN** its address appears in that build's sitemap
