# Spec Delta

## MODIFIED Requirements

### Requirement: Save from the detail page
The detail page SHALL offer a save control to signed-in users only, adding or removing the race from their selection. Signed-out users SHALL see no save control, and it SHALL appear on sign-in and disappear on sign-out without a reload. If the account rejects the change, the control SHALL keep its previous state and a translated error SHALL be shown on the page, which stays visible. The error SHALL clear on a later successful save of the same race, when another race opens, and when the account changes.

#### Scenario: Save
- **WHEN** a signed-in user taps save on a race that is not saved
- **THEN** the race is added to their selection and the control shows it as saved

#### Scenario: Save rejected
- **WHEN** a signed-in user taps save and the account rejects the change
- **THEN** the control keeps its previous state and a translated error is shown above the actions

#### Scenario: Unsave
- **WHEN** a signed-in user taps the control on a saved race
- **THEN** the race is removed from their selection and the control shows it as not saved

#### Scenario: Unsave rejected
- **WHEN** a signed-in user taps the control on a saved race and the account rejects the removal
- **THEN** the control keeps showing the race as saved and a translated error is shown above the actions

#### Scenario: Another race opens
- **WHEN** a save is still running and the user opens another race
- **THEN** the result of that save is not shown on the other race's page

#### Scenario: Account changes
- **WHEN** the save error is shown and the user signs out or another account signs in
- **THEN** the error is cleared, and a save result from the previous account that arrives later is not shown

#### Scenario: Signed-out user sees no save control
- **WHEN** a signed-out user opens a race detail page
- **THEN** no Save button is shown
