## 1. Matching logic

- [ ] 1.1 Add `src/shared/utils/event-matching.ts` with title normalisation, title and location similarity, and `classifyParsedEvents` returning `new | duplicate | doubt` plus up to 3 candidates; thresholds as named constants
- [ ] 1.2 Unit tests with real examples from the 2026 calendar PDF: same event with different spelling, date moved 1 and 3 days, same title other date, other team, multi-day ranges
- [ ] 1.3 Export from `src/shared/utils/index.ts` and run `npm run sheriff`

## 2. Import service

- [ ] 2.1 Load existing events of the import's team (public when none) once per upload
- [ ] 2.2 Change `ImportService.importEvents` to take per-event decisions (create / update by id), drop the implicit `title|date` upsert, and return added and updated counts
- [ ] 2.3 Update `import.service` tests

## 3. Review UI

- [ ] 3.1 After parsing, classify events; drop certain duplicates from the list and show the skipped note with expandable list; rerun when the team selector changes
- [ ] 3.2 "Possible duplicate" panel with candidates and the three choices; block Confirm Import until every doubtful event has a choice
- [ ] 3.3 Dismiss and restore in the edit step and in the confirm list; return to the upload state when nothing is left; all-skipped message
- [ ] 3.4 Show the decision per row in Confirm Import and the added/updated split in the result message
- [ ] 3.5 nl/fr/en strings for the new texts; keep the new UI in a separate component to avoid growing `DocumentUpload.svelte`

## 4. Checks

- [ ] 4.1 Mocked e2e (`e2e/specs/`): upload with a certain duplicate, a doubtful one (each of the three choices) and a new one; dismiss and restore; mobile smoke at 375px
- [ ] 4.2 Update `docs/file-import.md`
- [ ] 4.3 Run check, sheriff, lint, stylelint, unit and e2e tests
- [ ] 4.4 Archive the change (`/opsx:archive`), syncing the delta spec into `openspec/specs/event-import/spec.md`
