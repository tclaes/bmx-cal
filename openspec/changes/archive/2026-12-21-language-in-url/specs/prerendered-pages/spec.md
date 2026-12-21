## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Language versions are linked for search engines
Every page with an address per language SHALL have a canonical link to its own address and `hreflang` links to each language version, itself included, with the Dutch address as `x-default`. A news article SHALL link only the languages it is written in. The sitemap SHALL list every language version of the content pages, and of each news article the languages it is written in.

#### Scenario: Links between versions
- **WHEN** a client requests `/en/guide`
- **THEN** its canonical link is `/en/guide` and its `hreflang` links are `en`, `nl` (`/guide`), `fr` (`/fr/guide`) and `x-default` (`/guide`)

#### Scenario: Article without a French text
- **WHEN** a news article has no French translation
- **THEN** its pages have no `hreflang` link for French
