## ADDED Requirements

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
