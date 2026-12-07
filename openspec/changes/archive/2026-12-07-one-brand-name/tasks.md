## 1. Brand name

- [x] 1.1 Replace the brand name in the en and fr locales, keeping generic calendar words translated
- [x] 1.2 Replace it in route titles, page titles, legal and news copy, `index.html` and the manifest `short_name`
- [x] 1.3 Replace it in the contact and password reset e-mails and the iCal export's calendar name

## 2. Checks

- [x] 2.1 Update tests that assert the old name; add a check that no locale, route title, `index.html` or manifest names the app "BMX Calendar" or "BMX Calendrier"
- [x] 2.2 Run check, lint, stylelint, unit and e2e tests (including the axe tests)
