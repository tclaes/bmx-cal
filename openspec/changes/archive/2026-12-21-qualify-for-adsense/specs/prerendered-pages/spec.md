## MODIFIED Requirements

### Requirement: Other addresses work as a single-page app
Every page that is not prerendered (including `/events/<id>` and `/news/<slug>` of content created after the build, `/my-events`, `/profile`, `/admin`, `/team-manager` and the sign-in pages) SHALL be served by the fallback page and work as before, including direct visits and reloads. An address that matches no page SHALL NOT be served by the fallback page (see "Unknown addresses return 404" in the page-loading spec).

#### Scenario: Direct visit to an event
- **WHEN** a visitor opens `/events/<id>` directly
- **THEN** the event detail page is shown as before

#### Scenario: Unknown address
- **WHEN** a visitor opens an address that matches no route
- **THEN** the not-found page is shown
