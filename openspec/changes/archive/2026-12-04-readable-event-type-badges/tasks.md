## 1. Shared badge

- [x] 1.1 Add `EventTypeBadge` to `src/libs/ui` (token text colour, colour dot from `color_code`, neutral fallback) and export it
- [x] 1.2 Unit test: name renders, dot gets the colour, text colour is not the type colour, fallback without colour

## 2. Use it

- [x] 2.1 Replace `.type-badge` in `TeamManagerDashboard.svelte`
- [x] 2.2 Replace `.event-badge` in `AdminDashboard.svelte`

## 3. Checks

- [x] 3.1 Remove the `.type-badge` exclusion from the team-manager axe test
- [x] 3.2 Add an axe test for the admin event list with a light event type colour
- [x] 3.3 Run check, lint, stylelint, unit and e2e tests; verify both pages in the browser
