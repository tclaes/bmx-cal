## MODIFIED Requirements

### Requirement: Ads load only after ad consent
AdSense SHALL load only for signed-out visitors who have accepted ad cookies, and only when a page shows an ad slot. A visitor who rejected ad cookies, or has not chosen yet, and a signed-in user SHALL NOT download AdSense. AdSense SHALL NOT load on pages without an ad slot.

#### Scenario: Visitor has not chosen
- **WHEN** a visitor who has not answered the consent message loads a page
- **THEN** AdSense is not requested

#### Scenario: Visitor rejected
- **WHEN** a visitor who rejected non-essential cookies loads a page
- **THEN** AdSense is not requested

#### Scenario: Visitor accepts in the consent message
- **WHEN** a signed-out visitor accepts ad cookies while on `/` and ads are enabled
- **THEN** AdSense loads without a page reload

#### Scenario: Returning visitor who accepted
- **WHEN** a signed-out visitor who accepted ad cookies earlier loads `/` and ads are enabled
- **THEN** AdSense loads after the page has loaded

#### Scenario: Signed-in user who accepted
- **WHEN** a signed-in user who accepted ad cookies loads any page
- **THEN** AdSense is not requested

#### Scenario: Page without an ad slot
- **WHEN** a visitor who accepted ad cookies loads a page other than `/`
- **THEN** AdSense is not requested
