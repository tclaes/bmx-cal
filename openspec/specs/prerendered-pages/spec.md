# prerendered-pages Specification

## Purpose

Which public pages are prerendered as HTML at build time, per language (content, meta and, for the home page and news, public data of the build) and how every other page is served by the single-page fallback.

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
Every page that is not prerendered (including `/events/<id>` and `/news/<slug>` of content created after the build, `/my-events`, `/profile`, `/admin`, `/team-manager` and the sign-in pages) SHALL be served by the fallback page and work as before, including direct visits and reloads. An address that matches no page SHALL NOT be served by the fallback page (see "Unknown addresses return 404" in the page-loading spec).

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
The home page, guide, FAQ, race day, tracks, about, news list and news article pages SHALL be prerendered once per language, each at its own address: Dutch without a prefix (`/faq`), French under `/fr` and English under `/en`. Each version SHALL have its language in the `lang` attribute of the `html` element, its texts, title and meta description in that language, and in-app links to the same language. The privacy policy and terms pages SHALL keep one address with Dutch HTML around their English text, and SHALL switch to the visitor's language after the app starts.

#### Scenario: Crawler reads the Dutch page
- **WHEN** a client without JavaScript requests `/faq`
- **THEN** the HTML is in Dutch and has `lang="nl"`

#### Scenario: Crawler reads the French page
- **WHEN** a client without JavaScript requests `/fr/faq`
- **THEN** the HTML is in French, has `lang="fr"`, a French title and meta description, and its links to other public pages start with `/fr`

#### Scenario: Legal page
- **WHEN** a visitor whose saved language is French opens `/terms`
- **THEN** the navigation and footer show in French once the app has started

### Requirement: News articles are served as HTML
The page of every news article that is published at build time SHALL be prerendered in every language, with its title, date, text, meta description and canonical link in the HTML. After the app starts, the article SHALL be loaded again so changes made after the build are shown; if that load fails, the built article SHALL stay readable. An article published after the build SHALL open at its address through the app. A build that cannot read the articles SHALL warn and continue without article pages.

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

### Requirement: Language versions are linked for search engines
Every page with an address per language SHALL have a canonical link to its own address and `hreflang` links to each language version, itself included, with the Dutch address as `x-default`. A news article SHALL link only the languages it is written in. The sitemap SHALL list every language version of the content pages, and of each news article the languages it is written in.

#### Scenario: Links between versions
- **WHEN** a client requests `/en/guide`
- **THEN** its canonical link is `/en/guide` and its `hreflang` links are `en`, `nl` (`/guide`), `fr` (`/fr/guide`) and `x-default` (`/guide`)

#### Scenario: Article without a French text
- **WHEN** a news article has no French translation
- **THEN** its pages have no `hreflang` link for French
