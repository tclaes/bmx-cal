# Proposal

## Why

The title normalization of issue 160 stores one title per event in the house style, with English series names (`European Cup Round 3/4 Zolder BE`) and Dutch regional races (`Regionale wedstrijd Dessel`). The app shows that title unchanged in every language, so French and Dutch visitors see event names in another language. Shipped as a hotfix.

Tracks GitHub issue 174.

## What Changes

- `localizeEventTitle(title, labels)` in `src/shared/utils/event-title.ts` translates the series name, `Round` and `Regionale wedstrijd [Indoor]` of a normalized title. Places, country codes, Belgian short names and other titles stay as stored.
- New `eventTitles` labels in the nl, fr and en locales.
- The calendar rows, the hero, the event detail heading and browser tab title show the translated title, and the search also matches it.
- Version 1.3.1 (optional update).

## Capabilities

### Modified Capabilities

- `calendar-overview`: event titles follow the selected language.

## Non-goals

- No change to stored titles, so no data migration.
- Free-text titles from no known series are not translated.
- The iCal feed and export keep the stored title.
