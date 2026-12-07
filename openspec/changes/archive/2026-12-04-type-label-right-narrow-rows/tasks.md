## 1. Layout

- [x] 1.1 Narrow `RaceRow`: place `.type` in the top-right of the content column, left of `.save` when present
- [x] 1.2 Reserve title space on the right for the label, and for label plus star
- [x] 1.3 Keep the wide layout's type column unchanged

## 2. Checks

- [x] 2.1 Update the `design-system` spec
- [x] 2.2 Mobile e2e check (layout is not measurable in jsdom) that the label sits left of the star and right of the title
- [x] 2.3 Run check, lint, stylelint, unit and e2e tests; verify calendar and My calendar at 375px, signed in and out, and desktop
