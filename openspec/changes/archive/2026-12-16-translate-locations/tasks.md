# Tasks

## 1. Countries

- [x] 1.1 Add `src/shared/utils/country.ts`: `resolveCountryCode(raw)` and `countryNames(code)` (en, nl, fr) with `Intl.DisplayNames`
- [x] 1.2 Unit tests: codes, names in each language, case and spaces, unknown values

## 2. Cities

- [x] 2.1 Add `src/shared/utils/place-names.ts`: frames and result check, source language by country, cache in `localStorage`, one-at-a-time queue, `cityName` store
- [x] 2.2 Use only `available` pairs on load; create `downloadable` pairs from the language switch change
- [x] 2.3 Unit tests with a fake `Translator`: accepted, rejected frame, too long, source equals target, Belgian nl then fr, no API, cache hit

## 3. Views and search

- [x] 3.1 `formatLocation` and `getRaceView` take an optional `cityName` and replace the city in the location line
- [x] 3.2 Pass `$cityName` in CalendarRaceRow, CalendarHero, EventDetailPage and MyEventsPage
- [x] 3.3 `searchEvents` matches country names in every language and the shown city; pass them from `visible-events.ts`
- [x] 3.4 Unit tests for the location line and the search

## 4. Finish

- [x] 4.1 Check, sheriff, stylelint, vitest, build
- [ ] 4.2 Check the frames by hand in desktop Chrome (Tom)
- [x] 4.3 Archive this change and sync the `calendar-overview` spec
