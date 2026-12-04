## 1. Hide the controls

- [x] 1.1 Add a `canSave` prop to `CalendarHero` and `CalendarRaceRow`; `EventList` sets it from `$authStore.user`
- [x] 1.2 Hide the Save button on `EventDetailPage` when signed out, and drop the empty actions row
- [x] 1.3 Keep the hero layout right without the star (no corner padding reserved for it)

## 2. Specs and tests

- [x] 2.1 Update the `calendar-overview` and `event-detail` specs
- [x] 2.2 Unit tests: no star signed out, stars appear on sign-in and go on sign-out (list and detail page)
- [x] 2.3 Run check, lint, stylelint and unit tests; verify signed-out and signed-in in the browser
