# profile Specification

## Purpose
The signed-in user's account page: deadline notification settings, app version and updates, password change and account deletion.

## Requirements

### Requirement: Notification settings behind a flag
The profile page SHALL show the deadline notification settings as its first card to signed-in users while the `notifications` feature flag is on. While it is off, the card SHALL NOT be shown and no push subscription calls SHALL be made from the page.

#### Scenario: Flag off
- **WHEN** the notifications flag is off
- **THEN** the profile page shows no notification card and makes no push subscription check

#### Scenario: Flag on
- **WHEN** the flag is on and a signed-in user opens the profile page
- **THEN** the notification card is shown first and lets the user turn push on or off

#### Scenario: Permission declined
- **WHEN** the user turns push on and declines the browser's permission prompt
- **THEN** push stays shown as off

### Requirement: Test notification shows its outcome
When a signed-in user with push turned on sends a test notification from the profile page, the page SHALL show how many of their devices got it and on how many it failed, and SHALL say so when no device is linked to their account. The outcome SHALL be shown under the notification buttons.

#### Scenario: Test reached the devices
- **WHEN** the test notification is sent to every linked device
- **THEN** the page shows the number of devices it was sent to and zero failures

#### Scenario: Every device failed
- **WHEN** the push service refuses the test for every linked device
- **THEN** the page shows the number of failures as an error, although the request itself succeeded

#### Scenario: No device linked
- **WHEN** no device is linked to the account
- **THEN** the page says no device is linked and suggests turning notifications off and on again

#### Scenario: Request fails
- **WHEN** the test request itself fails
- **THEN** the page shows that the test could not be sent
