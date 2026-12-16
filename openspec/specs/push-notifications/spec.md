# push-notifications Specification

## Purpose
How a device subscribes to and unsubscribes from web push deadline reminders, independent of the page that shows the notification toggle.

## Requirements

### Requirement: Turning push off affects only this device
When a signed-in user turns deadline notifications off, the app SHALL unsubscribe this browser and remove only the stored subscription for this browser's push endpoint. The user's other devices SHALL keep their stored subscriptions and keep getting reminders. When this browser has no push subscription, no stored subscription SHALL be removed.

#### Scenario: Two devices
- **WHEN** a user with push on on a phone and a laptop turns push off on the laptop
- **THEN** only the laptop's stored subscription is removed
- **AND** the phone keeps getting reminders

#### Scenario: No subscription in this browser
- **WHEN** the user turns push off in a browser that has no push subscription
- **THEN** no stored subscription is removed
