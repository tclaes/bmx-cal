## ADDED Requirements

### Requirement: News articles are served as HTML
The page of every news article that is published at build time SHALL be prerendered in Dutch, with its title, date, text, meta description and canonical link in the HTML. After the app starts, the article SHALL be loaded again so changes made after the build are shown; if that load fails, the built article SHALL stay readable. An article published after the build SHALL open at its address through the app. A build that cannot read the articles SHALL warn and continue without article pages.

#### Scenario: Crawler without JavaScript
- **WHEN** a client without JavaScript requests `/news/<slug>` of an article published at build time
- **THEN** the response HTML contains the article title, its date and its text

#### Scenario: Article edited after the build
- **WHEN** an article's text changed after the last build and a visitor opens it
- **THEN** the page shows the new text once the browser has loaded the article

#### Scenario: Article published after the build
- **WHEN** a visitor opens the address of an article published after the last build
- **THEN** a loading placeholder is shown, then the article

#### Scenario: Article unpublished after the build
- **WHEN** a visitor opens a prerendered article that is no longer published
- **THEN** the not-found message replaces the article once the browser has checked it

## MODIFIED Requirements

### Requirement: Other addresses work as a single-page app
Every address that is not prerendered (including `/events/<id>` and `/news/<slug>` of content created after the build, `/my-events`, `/profile`, `/admin`, `/team-manager` and the sign-in pages) SHALL be served by the fallback page and work as before, including direct visits and reloads.

#### Scenario: Direct visit to an event
- **WHEN** a visitor opens `/events/<id>` directly
- **THEN** the event detail page is shown as before

#### Scenario: Unknown address
- **WHEN** a visitor opens an address that matches no route
- **THEN** the not-found page is shown
