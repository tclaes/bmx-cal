# Spec Delta

## ADDED Requirements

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
