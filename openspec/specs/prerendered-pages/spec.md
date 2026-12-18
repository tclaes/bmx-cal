# prerendered-pages Specification

## Purpose

Which public pages are prerendered as Dutch HTML at build time (content, meta and, for the home page and news, public data of the build) and how every other address is served by the single-page fallback.

## Requirements

### Requirement: Public content pages are served as HTML
The guide, FAQ, race day, tracks, about, news list, privacy policy and terms pages SHALL be prerendered at build time, so their main content, title, meta description and canonical link are present in the HTML before any JavaScript runs.

#### Scenario: Crawler without JavaScript
- **WHEN** a client without JavaScript requests `/faq`
- **THEN** the response HTML contains the FAQ questions, the FAQ page title and its meta description

#### Scenario: Visitor with JavaScript
- **WHEN** a visitor opens `/faq` in a browser
- **THEN** the page becomes interactive without visibly reloading, and works as before

### Requirement: Home page with the race list is served as HTML
The home page `/` SHALL be prerendered with its header, footer, title, meta description, canonical link and the list of public races as they were at build time, read with the anon key so only public races appear. After the app starts in the browser, the races SHALL be loaded again and replace the baked list, so a visitor never keeps seeing build-time data.

#### Scenario: Home page without JavaScript
- **WHEN** a client without JavaScript requests `/`
- **THEN** the HTML contains the site title, meta description, navigation and the upcoming public races with their dates and places

#### Scenario: Race changed after the deploy
- **WHEN** a race's date changed after the last deploy and a visitor opens `/`
- **THEN** the page shows the new date once the browser has loaded the races

#### Scenario: Team events stay out of the HTML
- **WHEN** the home page is prerendered
- **THEN** team-only events are not in the HTML

#### Scenario: Database unreachable at build time
- **WHEN** Supabase cannot be read during the build
- **THEN** the build succeeds with a warning and the home page is prerendered without races, which load in the browser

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
