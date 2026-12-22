# analytics Specification

## Purpose

Which events the app sends to Google Analytics, when, and the privacy limits on them.

## Requirements

### Requirement: Signup event
The app SHALL send the Google Analytics 4 event `sign_up` with the parameter `method` set to `email` once each time an account is created successfully on the registration page. It SHALL NOT send the event when the signup fails.

#### Scenario: Account created
- **WHEN** a visitor submits the registration form and Supabase creates the account
- **THEN** a `sign_up` event with `method: 'email'` is sent to Google Analytics

#### Scenario: Signup fails
- **WHEN** Supabase rejects the signup (for example, the email is already registered)
- **THEN** no `sign_up` event is sent

### Requirement: Analytics only where configured
Analytics events, page views included, SHALL only be sent in production builds that have a Google Analytics measurement id. What Google Analytics may store SHALL follow the visitor's Consent Mode choice.

#### Scenario: Development or preview build
- **WHEN** the app runs in development, or was built without `VITE_GA_MEASUREMENT_ID`
- **THEN** no analytics event is sent

### Requirement: Page views
Every page a visitor opens SHALL be counted as one page view: the first page of a visit and each later page opened inside the app.

#### Scenario: First page of a visit
- **WHEN** a visitor opens the site on any page
- **THEN** one page view for that page is sent, without a further click

#### Scenario: Next page inside the app
- **WHEN** the visitor goes to another page inside the app
- **THEN** exactly one page view for the new page is sent

### Requirement: No personal data in analytics
Analytics events SHALL NOT contain the user's id, email address, sign-in or password reset tokens, or other personal data.

#### Scenario: Password reset link
- **WHEN** a visitor opens a password reset link with a token in its query string
- **THEN** the token is removed from the address before Google Analytics loads

#### Scenario: Signup event payload
- **WHEN** the `sign_up` event is sent
- **THEN** its only parameter is `method`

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
