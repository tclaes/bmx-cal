## ADDED Requirements

### Requirement: Ads only next to content
An ad slot SHALL render only when the race list has finished loading without error and shows at least one race. Pages without publisher content (sign-in, register, password reset, profile, admin, team manager, bug report, not-found) SHALL never show an ad slot.

#### Scenario: List still loading
- **WHEN** a signed-out visitor with ad consent opens `/` and the races are still loading
- **THEN** no ad slot is shown

#### Scenario: Empty result
- **WHEN** the filters leave no races in the list
- **THEN** no ad slot is shown

#### Scenario: Load error
- **WHEN** the races fail to load
- **THEN** no ad slot is shown

#### Scenario: Races shown
- **WHEN** the list shows races and every other ad condition holds
- **THEN** the ad slot for the current layout is shown
