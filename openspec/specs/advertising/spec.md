# advertising Specification

## Purpose
Where, when and to whom the app shows AdSense ads, and how an ad slot behaves: only on the home page, only in the browser, only for signed-out visitors who allowed ads, behind the `home_ads` flag.

## Requirements
### Requirement: Ads only on the home page for signed-out visitors
The app SHALL show ad slots only on the home page (`/`), only in a browser tab (not in the installed app) and only to visitors who are not signed in. When it is unknown whether a condition holds, no slot SHALL render.

#### Scenario: Signed-out visitor with ad consent
- **WHEN** a signed-out visitor who accepted ad cookies opens `/` and the `home_ads` flag is on
- **THEN** the ad slot for the current layout is shown

#### Scenario: Signed-in user
- **WHEN** a signed-in user opens `/`
- **THEN** no ad slot is shown and AdSense is not requested

#### Scenario: Sign-in state still loading
- **WHEN** the app has not yet determined whether the visitor is signed in
- **THEN** no ad slot is shown

#### Scenario: Installed app
- **WHEN** a signed-out visitor with ad consent opens `/` in the installed app (standalone display mode)
- **THEN** no ad slot is shown and AdSense is not requested

#### Scenario: Another page
- **WHEN** a signed-out visitor with ad consent opens any page other than `/`
- **THEN** no ad slot is shown

#### Scenario: Visitor signs in on the home page
- **WHEN** a visitor signs in while ad slots are shown
- **THEN** the ad slots are removed without a page reload

### Requirement: Ads are switched on and configured
An ad slot SHALL render only when the visitor has granted ad consent, the `home_ads` feature flag is on, the app is a production build, and the slot id for that position is configured.

#### Scenario: No ad consent
- **WHEN** a signed-out visitor who did not grant ad consent opens `/`
- **THEN** no ad slot is shown

#### Scenario: Flag off
- **WHEN** the `home_ads` flag is off, missing or not loaded
- **THEN** no ad slot is shown

#### Scenario: Slot id missing
- **WHEN** the build has no slot id for the current position
- **THEN** no ad slot is shown

### Requirement: One ad per layout
The home page SHALL show at most one ad slot at a time, and only the slot for the current layout SHALL be rendered: from 1024px one slot at the bottom of the right sidebar, below the subscribe block; below 1024px one slot in the race list after the 5th upcoming race (or after the last upcoming race when there are fewer).

#### Scenario: Phone
- **WHEN** a signed-out visitor with ad consent opens `/` on a screen narrower than 1024px
- **THEN** exactly one ad slot is in the page, after the 5th upcoming race

#### Scenario: Desktop
- **WHEN** a signed-out visitor with ad consent opens `/` on a screen of 1024px or wider
- **THEN** exactly one ad slot is in the page, at the bottom of the sidebar, and none in the race list

### Requirement: Ad slots do not shift the page
Each ad slot SHALL reserve its height before the ad loads, so that a loading or late ad does not move content the visitor can see. An unfilled slot SHALL only collapse when it is outside the viewport.

#### Scenario: Ad fills late
- **WHEN** an ad loads after the race list has rendered
- **THEN** no visible content above or beside the slot moves

#### Scenario: No ad available in view
- **WHEN** AdSense returns no ad for a slot that is in the viewport
- **THEN** the slot keeps its reserved space

### Requirement: Ads are clearly labelled
Every ad slot SHALL show a translated "Advertisement" label (nl, fr, en), SHALL be visually separated from race rows using the design tokens of the dark theme, and SHALL be exposed to assistive technology as a labelled complementary region.

#### Scenario: Dutch interface
- **WHEN** the interface language is Dutch
- **THEN** the slot's label reads "Advertentie"

### Requirement: Ads only next to content
An ad slot SHALL render only next to at least one race that is on screen, and never while the page shows a loading state, an error or an empty list. Races that were built into the page count as races while the current list loads. Pages without publisher content (sign-in, register, password reset, profile, admin, team manager, bug report, not-found) SHALL never show an ad slot.

#### Scenario: List still loading
- **WHEN** a signed-out visitor with ad consent opens `/` and no race is on screen yet because the list is still loading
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
