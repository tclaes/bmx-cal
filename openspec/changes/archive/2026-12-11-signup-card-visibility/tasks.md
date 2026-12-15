# Tasks

## 1. Sign-up card

- [x] 1.1 Replace the call-to-action block with the compact card, with texts in nl, fr and en and unused texts removed; verify with a unit test for its actions and `npm run check`
- [x] 1.2 Do not render it until the sign-in state is known; verify a test shows no card while loading or when signed in

## 2. Placement and closing

- [x] 2.1 Show the card below the next race under 1024px, or above the list content without one; verify with mobile end-to-end checks for both
- [x] 2.2 Move the card to the top of the sidebar from 1024px; verify with a desktop end-to-end check
- [x] 2.3 Add the close control and the 30-day memory under 1024px; verify unit tests for within 30 days, after 30 days and blocked storage

## 3. Desktop filters

- [x] 3.1 Put the date range and "show past events" behind "More filters" for signed-out visitors on desktop, open when one is set; verify with component tests for signed out, active filter and signed in

## 4. Integration

- [x] 4.1 Check the layout at 375px, 768px and 1440px in all three languages, and that `npm test`, `npm run test:e2e:mock`, `npm run stylelint` and `npm run lighthouse` pass
