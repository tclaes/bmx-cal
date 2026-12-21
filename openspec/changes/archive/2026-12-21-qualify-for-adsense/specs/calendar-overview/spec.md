## ADDED Requirements

### Requirement: Home intro
The home page SHALL show a short intro above the race list that explains what BMX Kalender is and links to the guide, the tracks page and the calendar subscription. The intro SHALL be in the prerendered HTML in Dutch and follow the selected language in the browser. On narrow screens only its first sentence SHALL show until the visitor expands it.

#### Scenario: Crawler without JavaScript
- **WHEN** `/` is requested with JavaScript disabled
- **THEN** the intro text and its links are in the HTML

#### Scenario: Phone
- **WHEN** a visitor opens `/` on a narrow screen
- **THEN** the intro shows one sentence with a control to read more, and the next race stays near the top
