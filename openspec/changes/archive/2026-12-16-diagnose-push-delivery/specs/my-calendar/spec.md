## ADDED Requirements

### Requirement: Test notification shows its outcome
When a signed-in user with push turned on sends a test notification from My calendar, the page SHALL show how many of their devices got it and on how many it failed, and SHALL say so when no device is linked to their account. The outcome SHALL be shown under the notification buttons and the race list SHALL stay visible.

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
- **THEN** the page shows that the test could not be sent and the races stay visible
