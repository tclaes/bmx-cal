# Tasks

## 1. Plate

- [x] 1.1 Rebuild `TypeLabel` as the side plate (mask outline, lip, rim, face, italic 800 code, `size` prop); verify with `src/tests/type-label.test.ts`
- [x] 1.2 Change `--race-3nc-stripe` to three parts and import Barlow Condensed 800 italic in `src/main.ts`

## 2. Chip

- [x] 2.1 Show the plate in `TypeChip` instead of the dot (plate only for known types, hidden plate plus name for others); verify with `src/tests/type-chip.test.ts`
- [x] 2.2 Give the plate more room in the narrow race row (`--row-type-width`) so long titles wrap before it

## 3. Design system and verification

- [x] 3.1 Update the design system artifact (TypeLabel and TypeChip cards, 3NC stripe, fonts)
- [x] 3.2 Run `npm run check`, `stylelint`, `npm test`, `npm run test:e2e:mock`, and check the calendar, My calendar, the hero and the detail header in the browser at phone and desktop width
