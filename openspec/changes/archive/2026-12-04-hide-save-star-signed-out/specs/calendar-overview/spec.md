# Spec Delta

## MODIFIED Requirements

### Requirement: Save race to my calendar
The hero and each row SHALL offer a save control (star) to signed-in users only, adding or removing the race from the selection synced to their account. Signed-out users SHALL see no star, and the stars SHALL appear on sign-in and disappear on sign-out without a reload. If the account rejects the change, the star SHALL keep its previous state and a translated error SHALL be shown above the list without hiding it.

#### Scenario: Save
- **WHEN** a signed-in user taps the star on a race that is not saved
- **THEN** the race is added to their selection and the star shows as saved

#### Scenario: Unsave
- **WHEN** a signed-in user taps the star on a saved race
- **THEN** the race is removed from their selection and the star shows as not saved

#### Scenario: Star does not open the detail page
- **WHEN** the user taps the star on a row
- **THEN** the selection changes and the race detail page is not opened

#### Scenario: Save rejected
- **WHEN** a signed-in user taps the star and the account rejects the change
- **THEN** the star keeps its previous state and a translated error is shown above the list, which stays visible

#### Scenario: Signed-out user sees no star
- **WHEN** a signed-out user opens the calendar
- **THEN** neither the hero nor any row shows a save star

#### Scenario: Auth change updates the stars
- **WHEN** the user signs in or out while on the calendar
- **THEN** the save stars appear or disappear without a reload
