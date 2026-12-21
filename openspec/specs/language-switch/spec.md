# language-switch Specification

## Purpose
Defines how users see and change the interface language: the control, the locales it offers, its accessible name, how a choice applies and persists, and how the address and the browser language decide what a visitor sees.

## Requirements

### Requirement: Language switch is a native select
The application SHALL offer the language switch as a native select control that lists every supported locale (English, Nederlands, Français), with the current locale selected.

#### Scenario: Current locale preselected
- **WHEN** a page loads with the interface in Dutch
- **THEN** the language select shows Dutch as the selected option

#### Scenario: Every locale offered
- **WHEN** the user opens the language select
- **THEN** it offers English, Dutch and French, and nothing else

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

### Requirement: Accessible name in the current language
The language select SHALL have an accessible name in the current interface language: "Language", "Taal" or "Langue".

#### Scenario: Screen reader in French
- **WHEN** the interface is in French and the language select receives focus
- **THEN** assistive technology announces it as "Langue"

### Requirement: Shown at the right of the navigation bar
The language select SHALL be shown in the navigation bar at every viewport width, as its rightmost element and outside the list of navigation links. Below 1024px it SHALL sit in the bar next to the menu toggle, and the mobile menu SHALL NOT contain a language select. There SHALL be exactly one language select on the page.

#### Scenario: Desktop
- **WHEN** the navigation bar is shown at 1024px or 1280px, with a signed-in admin seeing every link
- **THEN** it contains exactly one language select, to the right of every navigation link and the sign-out link, fully inside the bar, vertically centred with the links and no taller than them

#### Scenario: Mobile bar
- **WHEN** a page loads at 375px
- **THEN** the language select is visible in the bar to the left of the menu toggle, with a touch target of at least 44px, and changing it switches the language without opening the menu

#### Scenario: Mobile menu
- **WHEN** the user opens the mobile menu at 375px
- **THEN** the menu contains no language select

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
