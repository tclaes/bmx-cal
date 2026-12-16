## ADDED Requirements

### Requirement: Public content pages are served as HTML
The guide, FAQ, race day, tracks, about, news list, privacy policy and terms pages SHALL be prerendered at build time, so their main content, title, meta description and canonical link are present in the HTML before any JavaScript runs.

#### Scenario: Crawler without JavaScript
- **WHEN** a client without JavaScript requests `/faq`
- **THEN** the response HTML contains the FAQ questions, the FAQ page title and its meta description

#### Scenario: Visitor with JavaScript
- **WHEN** a visitor opens `/faq` in a browser
- **THEN** the page becomes interactive without visibly reloading, and works as before

### Requirement: Home page shell is served as HTML
The home page `/` SHALL be prerendered with its header, footer, title, meta description and canonical link. Races SHALL still be loaded in the browser, so the list is never older than the database.

#### Scenario: Home page without JavaScript
- **WHEN** a client without JavaScript requests `/`
- **THEN** the HTML contains the site title, meta description and navigation

### Requirement: Other addresses work as a single-page app
Every address that is not prerendered (including `/events/<id>`, `/news/<slug>`, `/my-events`, `/profile`, `/admin`, `/team-manager` and the sign-in pages) SHALL be served by the fallback page and work as before, including direct visits and reloads.

#### Scenario: Direct visit to an event
- **WHEN** a visitor opens `/events/<id>` directly
- **THEN** the event detail page is shown as before

#### Scenario: Unknown address
- **WHEN** a visitor opens an address that matches no route
- **THEN** the not-found page is shown

### Requirement: No personal content in prerendered HTML
Prerendered HTML SHALL NOT contain anything that depends on the visitor: sign-in state, saved races, cookie consent or ads. Those parts SHALL appear only after the app has started in the browser.

#### Scenario: Signed-in user opens a content page
- **WHEN** a signed-in user opens `/guide`
- **THEN** the HTML shows the signed-out navigation, and the signed-in navigation replaces it once the session is restored

### Requirement: Language of prerendered HTML
Prerendered HTML SHALL be in Dutch, with `lang="nl"` on the `html` element, until URLs carry the language. After the app starts, the page SHALL switch to the visitor's chosen or detected language as before.

#### Scenario: Crawler reads a content page
- **WHEN** a client without JavaScript requests `/faq`
- **THEN** the HTML is in Dutch and has `lang="nl"`

#### Scenario: French visitor
- **WHEN** a visitor whose saved language is French opens `/faq`
- **THEN** the page shows in French once the app has started
