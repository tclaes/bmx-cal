## ADDED Requirements

### Requirement: Analytics cookies only after a choice
Google Analytics SHALL store cookies only after the visitor allowed analytics cookies. While Google's consent message is not served, the app's own cookie banner SHALL ask for that choice, for analytics only, in the visitor's language, with equally prominent accept and reject buttons. The banner SHALL NOT block the page, SHALL NOT allow advertising cookies, and SHALL only exist in builds with a Google Analytics measurement id.

#### Scenario: First visit
- **WHEN** a visitor without a stored choice opens a page and Google's consent message does not appear
- **THEN** the cookie banner appears after the page has loaded, and analytics storage stays denied until the visitor accepts

#### Scenario: Visitor accepts
- **WHEN** the visitor accepts in the banner
- **THEN** analytics storage is granted, ad storage stays denied, the banner closes, and it does not appear on later visits

#### Scenario: Visitor rejects
- **WHEN** the visitor rejects in the banner
- **THEN** analytics storage stays denied, the banner closes, and it does not appear on later visits

#### Scenario: Visitor changes the choice
- **WHEN** a visitor clicks Cookie settings in the footer while Google's consent message is not served
- **THEN** the banner opens with the focus in it, and the new answer replaces the earlier one

### Requirement: Google's consent message takes over
Once Google's consent message handles a visitor, the app's own banner SHALL NOT be shown, the choice stored by it SHALL be removed, and Cookie settings SHALL reopen Google's message.

#### Scenario: Google starts serving its message
- **WHEN** Google's consent message appears for a visitor who answered the app's own banner earlier
- **THEN** the own banner stays closed, its stored choice is removed, and Cookie settings opens Google's message
