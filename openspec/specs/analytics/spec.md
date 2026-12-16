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

### Requirement: No personal data in analytics
Analytics events SHALL NOT contain the user's id, email address or other personal data.

#### Scenario: Signup event payload
- **WHEN** the `sign_up` event is sent
- **THEN** its only parameter is `method`
