## MODIFIED Requirements

### Requirement: Changing language applies immediately and persists
Selecting a language SHALL switch the interface to that language without a page reload, and the choice SHALL still apply after reloading the page. On a page with an address per language it SHALL go to the same page in the chosen language, keeping the scroll position and replacing the history entry; on any other page the address SHALL stay the same.

#### Scenario: Switching to Dutch
- **WHEN** the user selects Dutch in the language select
- **THEN** the page text changes to Dutch straight away

#### Scenario: Choice survives a reload
- **WHEN** the user has selected Dutch and reloads the page
- **THEN** the interface is still in Dutch

#### Scenario: Address follows the choice
- **WHEN** the user selects French on `/en/guide`
- **THEN** the French guide is shown at `/fr/guide` without a page load

## ADDED Requirements

### Requirement: The address decides the language of public pages
On a page with an address per language, the interface SHALL be in the language of the address. On other pages it SHALL keep the current language, and a direct visit SHALL use the saved language or else the browser language. A visitor who chose French or English earlier and opens a Dutch address SHALL be sent to the same page in their language, with query and hash; an address with a language prefix SHALL never be redirected.

#### Scenario: Returning French visitor
- **WHEN** a visitor whose saved language is French opens `/faq`
- **THEN** the French page is shown at `/fr/faq`, without the Dutch text showing first

#### Scenario: Shared English link
- **WHEN** a visitor whose saved language is French opens `/en/faq`
- **THEN** the English page is shown at `/en/faq`

#### Scenario: On to a page with one address
- **WHEN** a visitor on `/fr/faq` follows the sign-in link
- **THEN** the sign-in page is shown in French

### Requirement: Browser language is offered, not forced
A visitor who has not chosen a language and opens a public page in another language than their browser's SHALL stay on that page and get a link to it in their browser language (English when the browser language is not supported), written in that language. The link SHALL be part of the first paint, so the page does not shift. Following or closing it SHALL be remembered as the visitor's choice of language, and the link SHALL not be shown again.

#### Scenario: First visit with a French browser
- **WHEN** a visitor with a French browser and no saved language opens `/faq`
- **THEN** the Dutch page is shown with a link to `/fr/faq` in French

#### Scenario: Link closed
- **WHEN** that visitor closes the link and opens another page
- **THEN** the page is in Dutch and the link is not shown
