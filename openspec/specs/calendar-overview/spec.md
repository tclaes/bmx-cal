# calendar-overview Specification

## Purpose
The public calendar page: the next race hero, the race timeline, filters by search, type and date, export, the account call-to-action and its responsive layouts.

## Requirements

### Requirement: Next race hero
The calendar page SHALL open with a hero for the next upcoming race that shows its day and month, title, location, race type, registration state as a start-light, and a registration button when registration is open.

#### Scenario: Next race with open registration
- **WHEN** the next upcoming race has open registration
- **THEN** the hero shows its date, title, location, type label and a green start-light
- **AND** an INSCHRIJVEN button linking to the external registration page and the registration deadline are shown

#### Scenario: Next race not yet open
- **WHEN** registration for the next race opens in the future
- **THEN** the hero shows the opening date and no registration button

#### Scenario: No upcoming race
- **WHEN** there is no upcoming race that matches the active filters
- **THEN** no hero is shown
- **AND** the previous-races section is shown when past races are shown and match the filters, otherwise the empty state is shown

### Requirement: Race timeline list
Below the hero the page SHALL list the remaining upcoming races in date order as a timeline of race rows, with a heading and the number of upcoming races shown. Past races SHALL NOT appear in this list.

#### Scenario: Rows in date order
- **WHEN** several upcoming races exist
- **THEN** each race appears once as a row with its day and month, type label, title, location line and registration state
- **AND** the first race is not repeated outside the hero

#### Scenario: Row actions
- **WHEN** a row has open registration
- **THEN** it shows a registration button that is a separate link from the row link

#### Scenario: Ongoing race with livestream
- **WHEN** a race is ongoing and has a livestream url
- **THEN** its row offers a livestream link

#### Scenario: Count covers upcoming races only
- **WHEN** past races are shown
- **THEN** the number next to the list heading counts only the upcoming races in the list

### Requirement: Filtering
The page SHALL let users filter races by free-text search on city, country or race name, by race type (single or several chips, with an ALL chip that clears the type filter), by date range, and by showing past races. The race count and the hero SHALL reflect the active filters. The search SHALL match a race's country by its name in English, Dutch and French, whatever the selected language, when the stored country is an ISO code or a name in one of those languages; other stored countries SHALL match as stored. The search SHALL also match the city as it is shown.

#### Scenario: Type chip
- **WHEN** the user selects the CV chip
- **THEN** only CV races are listed and the CV chip is marked as selected

#### Scenario: Show past events
- **WHEN** the user enables "show past events"
- **THEN** the hero is the next upcoming race and the upcoming races are listed in date order
- **AND** past races that match the other filters are listed in the previous-races section below the upcoming races

#### Scenario: Reset
- **WHEN** the user resets the filters
- **THEN** search, types, dates and the past-events toggle return to their defaults

#### Scenario: No results
- **WHEN** no race matches the filters
- **THEN** an empty state with a reset action is shown

#### Scenario: Country in another language
- **WHEN** the selected language is EN and the user searches `Letland` or `Lettonie`
- **THEN** races whose location's country is stored as `Latvia` or `LV` are shown

#### Scenario: Unknown country
- **WHEN** a location's country is stored as a value that is no country code or name
- **THEN** the search matches it as stored

### Requirement: Responsive layout
On desktop (1024px and wider) the filters SHALL be shown in a sidebar next to the hero and list; on smaller screens the filters SHALL be reachable from a collapsible control above the list. All interactive elements on the page SHALL have a touch target of at least 44px.

#### Scenario: Desktop
- **WHEN** the viewport is 1024px or wider and the user is signed in
- **THEN** the filters appear in a right-hand sidebar, followed by the export action

#### Scenario: Desktop, signed out
- **WHEN** the viewport is 1024px or wider and the visitor is not signed in
- **THEN** the right-hand sidebar shows the account call-to-action followed by the filters

#### Scenario: Mobile
- **WHEN** the viewport is narrower than 768px
- **THEN** the filters are collapsed behind a control and the list uses the full width

### Requirement: Export and account call-to-action
The page SHALL offer signed-in users export of the currently listed races to an iCal file, and SHALL show the account call-to-action to signed-out visitors only, readable on the dark theme. Signed-out visitors SHALL NOT see the export action; it SHALL appear on sign-in and disappear on sign-out without a reload.

#### Scenario: Export
- **WHEN** a signed-in user taps export
- **THEN** an iCal file with the currently listed races is downloaded

#### Scenario: Signed-in user
- **WHEN** the user is signed in
- **THEN** the export action is shown and the account call-to-action is not shown

#### Scenario: Signed-out visitor
- **WHEN** the visitor is not signed in
- **THEN** the account call-to-action is shown and the export action is not shown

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

### Requirement: Localised text
All text on the page SHALL come from the nl, fr and en locale files and SHALL follow the selected language, including dates and registration messages.

#### Scenario: Language switch
- **WHEN** the user switches from NL to FR
- **THEN** headings, filter labels, month names, registration messages and button labels change to French

### Requirement: Previous races section
When past races are shown, the page SHALL list them in a separate section below the upcoming races, under a "Previous races" heading, grouped per calendar year of the race date. Each year SHALL have a heading with the year and its number of races. Years SHALL be ordered newest first, and races within a year most recent first.

#### Scenario: Section below upcoming races
- **WHEN** "show past events" is on and both upcoming and past races match the filters
- **THEN** the previous-races section with its heading appears after the last upcoming race

#### Scenario: Grouped per year, newest first
- **WHEN** the shown past races fall in 2024 and 2025
- **THEN** the 2025 group comes before the 2024 group
- **AND** each group's heading shows the year and the number of races in that group
- **AND** within each group the most recent race comes first

#### Scenario: Past events hidden
- **WHEN** "show past events" is off
- **THEN** no previous-races section and no year headings are shown

#### Scenario: Only past races match
- **WHEN** "show past events" is on and the filters match only past races
- **THEN** no hero, upcoming list or empty state is shown
- **AND** the previous-races section is shown with its year groups

#### Scenario: Localised headings
- **WHEN** the user switches the language
- **THEN** the section heading and the year race counts are shown in that language

### Requirement: Type label follows the database
The type label SHALL use the color and short code stored on the event type, except for a built-in type that has had neither its color nor its short code changed, which keeps its design tokens. Text SHALL stay readable on any chosen color.

#### Scenario: New type on the calendar
- **WHEN** an event has a type added by an admin
- **THEN** its label uses that type's color and short code, not the grey "unknown" style

#### Scenario: Built-in type not edited
- **WHEN** a built-in type has had neither its color nor its short code changed by an admin
- **THEN** its label keeps today's design-token look

#### Scenario: Light chosen color
- **WHEN** an admin picks a light color
- **THEN** the label text is dark and has contrast of at least 4.5:1

### Requirement: Save star position in the hero
The next race hero SHALL show the save star in its top-right corner at every width.

#### Scenario: Wide hero
- **WHEN** a signed-in user sees the hero on a wide screen
- **THEN** the star is in the top-right corner, level with the hero label
- **AND** the start-light does not overlap it

#### Scenario: Narrow hero
- **WHEN** a signed-in user sees the hero on a narrow screen
- **THEN** the star is in the top-right corner

### Requirement: Account call-to-action placement
The account call-to-action SHALL be a compact card with a headline, a short text, a create-account action and a sign-in link, shown at every width to signed-out visitors only. It SHALL NOT appear before the sign-in state is known.

#### Scenario: Below desktop width
- **WHEN** a signed-out visitor opens the calendar on a screen narrower than 1024px
- **THEN** the card is shown directly below the next race

#### Scenario: Below desktop width without a next race
- **WHEN** no upcoming race matches the filters on a screen narrower than 1024px
- **THEN** the card is shown above the list content or empty state

#### Scenario: Desktop
- **WHEN** a signed-out visitor opens the calendar on a screen 1024px or wider
- **THEN** the card is at the top of the sidebar and has no close control

#### Scenario: Signed-in user opens the page
- **WHEN** a signed-in user opens the calendar
- **THEN** the card is never shown, also while the sign-in state is loading

### Requirement: Closing the account call-to-action
Below 1024px the visitor SHALL be able to close the card. It SHALL then stay hidden on that device for 30 days.

#### Scenario: Close
- **WHEN** the visitor closes the card
- **THEN** it disappears at once and is not shown below 1024px on a later visit within 30 days

#### Scenario: After 30 days
- **WHEN** the visitor returns more than 30 days after closing the card
- **THEN** the card is shown again

#### Scenario: Storage unavailable
- **WHEN** the browser does not allow storing the choice
- **THEN** closing hides the card for the current visit and the page keeps working

### Requirement: Secondary filters for signed-out visitors
On screens 1024px and wider, signed-out visitors SHALL see the search and race type filters directly, with the date range and "show past events" behind a "More filters" control. Signed-in users SHALL see all filters directly.

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens the calendar on desktop with no date or past-events filter set
- **THEN** the date range and "show past events" are hidden until the visitor opens "More filters"

#### Scenario: Active secondary filter
- **WHEN** a date or "show past events" is set
- **THEN** the secondary filters are shown

#### Scenario: Signing in
- **WHEN** the visitor signs in
- **THEN** all filters are shown without a reload

### Requirement: Subscribe to the calendar
The calendar page SHALL offer every visitor, signed in or not and at every width, a control to subscribe to the full public calendar with Google Calendar, with Apple Calendar, or by copying the feed link. Its text SHALL say that calendar apps can take up to a day to show changes.

#### Scenario: Signed-out visitor on a phone
- **WHEN** a signed-out visitor opens the calendar on a screen narrower than 1024px
- **THEN** the subscribe control is shown below the race list

#### Scenario: Desktop
- **WHEN** the viewport is 1024px or wider
- **THEN** the subscribe control is shown in the sidebar below the filters and, when shown, the export action

#### Scenario: Filters are active
- **WHEN** filters are active and the user subscribes
- **THEN** the subscription is for the full public calendar, not the filtered list

#### Scenario: Copy link
- **WHEN** the user chooses to copy the link
- **THEN** `https://bmxkalender.be/calendar.ics` is on the clipboard and the control confirms it

#### Scenario: Clipboard unavailable
- **WHEN** the browser does not allow writing to the clipboard
- **THEN** the link is shown as selectable text

### Requirement: Event titles follow the selected language
The calendar rows, the next race hero, the event detail heading and the browser tab title SHALL show a normalized event title in the selected language: the international series name (European Cup, European Championship, UCI World Cup, UCI World Championship, 3 Nations Cup), `Round` and `Regionale wedstrijd [Indoor]` are translated from the nl, fr and en locale files. Places, country codes, the Belgian short names (TC, FC, CW, KVC, BK) and titles from no known series SHALL be shown as stored. The stored title does not change. The calendar search SHALL match both the stored and the shown title.

#### Scenario: French visitor
- **WHEN** the selected language is FR and an event is stored as `European Cup Round 3/4 Zolder BE`
- **THEN** the calendar shows `Coupe d’Europe Manche 3/4 Zolder BE`

#### Scenario: Regional race in English
- **WHEN** the selected language is EN and an event is stored as `Regionale wedstrijd Dessel`
- **THEN** the calendar shows `Regional race Dessel`

#### Scenario: Belgian series
- **WHEN** an event is stored as `TC Peer`
- **THEN** every language shows `TC Peer`

#### Scenario: Search in the shown language
- **WHEN** the selected language is NL and the user searches `europese beker`
- **THEN** events stored as `European Cup …` are found

### Requirement: City names follow the selected language
The location line of the calendar rows, the next race hero, My Events and the event detail page SHALL show the city in the selected language when the browser's built-in Translator API can translate it from a language of the location's country; otherwise, and whenever the translation fails or does not pass the check, the stored name SHALL be shown. The stored location does not change. A translation model SHALL only be downloaded after the user picks a language in the language switch. Translations SHALL be kept on the device so a city is translated at most once per language pair.

#### Scenario: Translated in Chrome
- **WHEN** the selected language is FR, the browser offers the Translator API with a Dutch to French model, and a Belgian race's city is stored as `Brussel`
- **THEN** the location line shows `Bruxelles`

#### Scenario: Browser without the API
- **WHEN** the browser has no Translator API
- **THEN** the location line shows the city as stored

#### Scenario: Doubtful translation
- **WHEN** the translator's result does not keep the frame sentence around the city
- **THEN** the city is shown as stored

#### Scenario: No download without a choice
- **WHEN** a visitor opens the calendar and the needed model is only downloadable
- **THEN** no model is downloaded and the stored city is shown
- **AND** after the visitor picks a language in the language switch the model is downloaded and the cities are translated

#### Scenario: Search the shown city
- **WHEN** the selected language is FR, `Brussel` is shown as `Bruxelles` and the user searches `bruxelles`
- **THEN** that race is found

### Requirement: Home intro
The home page SHALL show a short intro above the race list that explains what BMX Kalender is and links to the guide, the tracks page and the calendar subscription. The intro SHALL be in the prerendered HTML in Dutch and follow the selected language in the browser. On narrow screens only its first sentence SHALL show until the visitor expands it.

#### Scenario: Crawler without JavaScript
- **WHEN** `/` is requested with JavaScript disabled
- **THEN** the intro text and its links are in the HTML

#### Scenario: Phone
- **WHEN** a visitor opens `/` on a narrow screen
- **THEN** the intro shows one sentence with a control to read more, and the next race stays near the top
