## MODIFIED Requirements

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

## ADDED Requirements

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
