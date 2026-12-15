## 1. Remove the release notes popup

- [x] 1.1 Remove `WhatsNew.svelte` and its use in `AppLayout.svelte`
- [x] 1.2 Remove `shouldShowReleaseNotes`, `RELEASE_NOTES` and the `whatsNew*` strings (nl/fr/en and types)
- [x] 1.3 Remove the popup's unit tests and the `RELEASE_NOTES` mocks

## 2. Release news article

- [x] 2.1 Add the 1.3.0/1.3.1 article migration (nl/fr/en)
- [x] 2.2 Describe the release article in `docs/releases.md`; `notes` only feeds the GitHub Release
- [ ] 2.3 Apply the article migration to production (after Tom's go-ahead)

## 3. Wrap up

- [x] 3.1 Check, lint and unit tests pass
- [x] 3.2 Archive the change and sync the main specs
