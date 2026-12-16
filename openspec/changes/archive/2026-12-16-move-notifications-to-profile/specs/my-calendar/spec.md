## REMOVED Requirements

### Requirement: Notification settings behind a flag
**Reason**: The settings moved to the profile page.
**Migration**: See `profile` / "Notification settings behind a flag".

### Requirement: Test notification shows its outcome
**Reason**: The test button moved to the profile page.
**Migration**: See `profile` / "Test notification shows its outcome".

## ADDED Requirements

### Requirement: Notification settings hint
My calendar SHALL NOT show the deadline notification settings and SHALL make no push subscription calls. While the `notifications` feature flag is on, a signed-in user SHALL see one line that links to the profile page, where the settings are.

#### Scenario: Flag on, signed in
- **WHEN** the flag is on and a signed-in user opens My calendar
- **THEN** the page shows a link to the profile page and no notification settings

#### Scenario: Flag off or signed out
- **WHEN** the flag is off, or the visitor is signed out
- **THEN** no hint is shown
