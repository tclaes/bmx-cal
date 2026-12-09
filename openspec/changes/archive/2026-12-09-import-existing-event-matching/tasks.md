## 1. Matching logic

- [x] 1.1 Add `src/shared/utils/event-matching.ts` with title normalisation, title and location similarity, and `classifyParsedEvents` returning `new | duplicate | doubt` plus up to 3 candidates; thresholds as named constants
- [x] 1.2 Unit tests with real examples from the 2026 calendar PDF: same event with different spelling, date moved 1 and 3 days, same title other date and other year, recurring titles, short locations; the team scope is covered in the import service tests
- [x] 1.3 Export from `src/shared/utils/index.ts` and run `npm run sheriff`

## 2. Import service

- [x] 2.1 Load existing events of the import's team (public when none) once per upload
- [x] 2.2 Change `ImportService.importEvents` to take per-event decisions (create / update by id), drop the implicit `title|date` upsert, and return added and updated counts
- [x] 2.3 Update `import.service` tests

## 3. Review UI

- [x] 3.1 After parsing, classify events; drop certain duplicates from the list and show the skipped note with expandable list; lock the team selector during review
- [x] 3.2 "Possible duplicate" panel with candidates and the three choices; block Confirm Import until every doubtful event has a choice
- [x] 3.3 Dismiss and restore in the edit step and in the confirm list; return to the upload state when nothing is left; all-skipped message
- [x] 3.4 Show the decision per row in Confirm Import and the added/updated split in the result message
- [x] 3.5 Keep the new UI in separate components (`DuplicatePanel`, `ImportReviewLists`); texts are English like the rest of the admin import UI

## 4. Checks

- [x] 4.1 Mocked e2e (`e2e/specs/`): upload with a certain duplicate, a doubtful one (each of the three choices) and a new one; dismiss and restore; mobile smoke at 375px
- [x] 4.2 Update `docs/file-import.md`
- [x] 4.3 Run check, sheriff, lint, stylelint, unit and e2e tests
- [x] 4.4 Archive the change (`/opsx:archive`), syncing the delta spec into `openspec/specs/event-import/spec.md`
