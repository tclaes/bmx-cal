# design-system Specification

## Purpose
The Startlicht design foundation: colour, type and spacing tokens, race type labels, the registration start-light, the race row and the shared UI components every screen is built from.

## Requirements

### Requirement: Design tokens
The application SHALL define colours, typography, spacing and radii as CSS custom properties in `src/styles/variables.css`, and components SHALL use these tokens instead of hardcoded values.

#### Scenario: Component uses tokens
- **WHEN** a shared component is styled
- **THEN** its colours and font settings reference custom properties and contain no hex literals

### Requirement: Race type colours
The application SHALL provide label, stripe and dot-ring colours for the race types CV, TC, CW, 3NC, EC and WC, and an unknown type SHALL fall back to a neutral style.

#### Scenario: Known type
- **WHEN** a race of type EC is rendered
- **THEN** its label, stripe and dot use the EC token set

#### Scenario: Unknown type
- **WHEN** a race has a type without tokens
- **THEN** a neutral label is shown and nothing breaks

### Requirement: Registration start-light
The application SHALL show registration state with a start-light indicator driven by the existing registration status (open, opens soon, closed).

#### Scenario: Registration open
- **WHEN** a race is open for registration
- **THEN** the indicator is green and an INSCHRIJVEN button is shown

#### Scenario: Registration not yet open
- **WHEN** registration opens in the future
- **THEN** the opening time is shown and no button is shown

### Requirement: Clickable race row
A race row SHALL be fully clickable to its detail target while the registration button remains an independent link with a touch target of at least 44px.

#### Scenario: Tap on row
- **WHEN** the user taps any part of a row outside the registration button
- **THEN** the race detail is opened

#### Scenario: Tap on registration button
- **WHEN** the user taps INSCHRIJVEN
- **THEN** the external registration page opens and the row link is not triggered

### Requirement: Logo and app icons
The application SHALL use logo B1 (gear ring with calendar page, orange header and dot) in the header, favicon and PWA icons, and `theme-color` SHALL match the dark background.

#### Scenario: Header
- **WHEN** the app loads
- **THEN** the header shows logo B1 with the wordmark

### Requirement: Spacing uses design tokens
All `margin`, `padding`, `gap`, `row-gap` and `column-gap` declarations (including the legacy `grid-*gap` aliases) in application styles SHALL use the `--spacing-*` tokens defined in `src/styles/variables.css`.

#### Scenario: Component styles use tokens
- **WHEN** a `.svelte` `<style>` block or a `.css` file under `src/` declares margin, padding or gap
- **THEN** every non-zero length is `var(--spacing-*)` or a `calc()` expression with no hard-coded lengths, which may combine spacing tokens with other design tokens (for example `calc(var(--touch-target-min) + var(--spacing-sm))`)

#### Scenario: Permitted literals
- **WHEN** a spacing declaration uses `0`, `auto`, `inherit`, `initial`, `unset` or a percentage
- **THEN** it is allowed without a token

#### Scenario: Changing a token
- **WHEN** the value of `--spacing-md` is changed in `variables.css`
- **THEN** every margin, padding and gap that used 16px reflects the new value without further edits

### Requirement: Spacing regression prevention
The lint step that runs in CI SHALL fail when a spacing declaration introduces a hard-coded `px`, `rem` or `em` length, in any letter case. Other length units (`vh`, `vw`, `ch`, `pt` and the like) are out of scope of this check: the token requirement above still applies to them, and code review enforces it.

#### Scenario: Hard-coded value added
- **WHEN** a contributor adds `padding: 10px` or `padding: var(--spacing-sm) 0.75rem` to a component
- **THEN** `npm run stylelint` fails and reports the file and line

#### Scenario: Documented exception
- **WHEN** a declaration needs a literal for a technical reason, such as the visually-hidden `margin: -1px`
- **THEN** it carries a `stylelint-disable-next-line` comment that states the reason

### Requirement: Event-type badge
The application SHALL render an event type's name in a shared event-type badge whose text uses a token text colour, so it meets WCAG AA contrast (4.5:1) whatever the event type's `color_code`. The event type colour SHALL appear only as a non-text accent (a dot), and a missing colour SHALL fall back to a neutral dot.

#### Scenario: Light event type colour
- **WHEN** a badge renders for an event type with a light `color_code` such as `#FFD700`
- **THEN** the name is drawn in `--color-text-primary` and axe reports no `color-contrast` violation for it

#### Scenario: Type colour shown as accent
- **WHEN** a badge renders for an event type with a `color_code`
- **THEN** its dot has that colour and its text does not

#### Scenario: Event type without a colour
- **WHEN** a badge renders for an event type with no `color_code`
- **THEN** the dot uses a neutral token colour and the name still shows

#### Scenario: Both pages use the shared badge
- **WHEN** the team-manager event form or the admin event list shows an event type
- **THEN** it uses the shared badge, and neither page sets the badge colours inline

### Requirement: One brand name
The application SHALL call itself "BMX Kalender" in every language: in the logo, the home link label, page and document titles, meta tags, the manifest short name, the iCal export's calendar name, the footer copyright, e-mails and the copy that names the app. Generic words for a calendar SHALL stay translated. The manifest `name` and the calendar page heading ("BMX Events Calendar", "BMX Evenementenkalender") describe the page rather than name the app, and stay as they are.

#### Scenario: English interface
- **WHEN** the interface is in English
- **THEN** the About page title reads "About BMX Kalender" and the footer copyright names "BMX Kalender"

#### Scenario: French interface
- **WHEN** the interface is in French
- **THEN** the About page title reads "À propos de BMX Kalender"

#### Scenario: Generic calendar wording stays translated
- **WHEN** the interface is in English or French
- **THEN** phrases such as "Create my calendar" and "calendrier personnel" are unchanged

### Requirement: Type label placement in the race row
On a narrow race row the type label SHALL sit in the top-right corner of the row, directly left of the save star when the row has one, and the date column SHALL show only the day and month. The title SHALL wrap before the label and star and never overlap them. On a wide race row the type label SHALL keep its own column. Narrow and wide refer to the row's own width, not the screen's: a row is wide from 760px (`@container (min-width: 760px)`) and narrow below that.

#### Scenario: Narrow row with a save star
- **WHEN** a race row with a save star is narrower than 760px
- **THEN** the type label sits directly left of the star in the top-right corner and nothing is shown under the date

#### Scenario: Narrow row without a save star
- **WHEN** a race row without a save star is narrower than 760px
- **THEN** the type label sits alone in the top-right corner

#### Scenario: Long title
- **WHEN** a race title is long enough to wrap on a narrow row
- **THEN** it wraps before the type label and star and does not overlap them

#### Scenario: Wide row
- **WHEN** a race row is at least 760px wide, as in the desktop list
- **THEN** the type label keeps its own column between the registration state and the action

### Requirement: Menu toggle button
The menu toggle SHALL be a native button that reports whether the menu it controls is open (`aria-expanded`), names that menu (`aria-controls`), has an accessible name, and has a touch target of at least 44px. It SHALL show three bars when closed and a cross when open.

#### Scenario: Closed
- **WHEN** the menu is closed
- **THEN** the button has `aria-expanded="false"` and shows three bars

#### Scenario: Opened
- **WHEN** the user activates the button
- **THEN** it reports the toggle to its parent, `aria-expanded` becomes `"true"`, and the bars animate into a cross

#### Scenario: Reduced motion
- **WHEN** the user prefers reduced motion
- **THEN** the bars change state without animating

### Requirement: Race type side plate
The race type label SHALL be drawn as a BMX side plate: an outline with a flat top, a rear edge raked forward and round lower corners, a rim in the type's stripe colours, and the type code in Barlow Condensed 800 italic on the type's label colour. The plate SHALL keep its outline and rim at every size it is shown at, and an unknown type SHALL use the neutral plate.

#### Scenario: Known type
- **WHEN** a race of type World Cup is shown in the race list
- **THEN** its label is a white plate with a rainbow rim and the code WC

#### Scenario: Unknown type
- **WHEN** a race has a type without tokens, such as Training
- **THEN** a neutral grey plate with the first three letters is shown and nothing breaks

### Requirement: Type plate in filter chips
Each type filter chip SHALL show the race type plate, matching the label used in the race list, in the calendar filters and in My calendar.

#### Scenario: Known type
- **WHEN** a chip is shown for a known type such as World Cup
- **THEN** it shows the WC plate, without a dot and without repeating the code as text

#### Scenario: Other type
- **WHEN** a chip is shown for a type without its own plate colours, such as Training
- **THEN** it shows the neutral plate and the full type name

#### Scenario: Selection and accessibility
- **WHEN** a chip is selected
- **THEN** the selected state stays clearly visible, the chip's accessible name is the full type name (the plate is labelled "World Cup", not "WC"), and the touch target stays at least 44px

### Requirement: Skeleton placeholder
While content of a known shape loads in the browser, the page SHALL show grey placeholder shapes in the size of that content instead of a spinner, so the content replaces them without moving the rest of the page. Placeholders SHALL use colour tokens, SHALL pulse only when the visitor does not prefer reduced motion, and SHALL be hidden from assistive technology; the loading region SHALL carry `aria-busy="true"` and one translated loading status text. Each loading state SHALL have one skeleton component that holds its whole placeholder, and the page's loading branch SHALL render only that component.

#### Scenario: Reduced motion
- **WHEN** the visitor prefers reduced motion
- **THEN** the placeholders are shown without animation

#### Scenario: Screen reader
- **WHEN** a region with placeholders is read by a screen reader
- **THEN** one loading status is announced, not each placeholder

#### Scenario: Content arrives
- **WHEN** the data has loaded
- **THEN** the placeholders are replaced by the content without a layout shift of the content above or beside them
