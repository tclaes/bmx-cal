## 1. Implementation

- [x] 1.1 Move the switcher out of the nav list into its own slot at the right of the header bar, with a divider
- [x] 1.2 Keep it in the bar below 1024px, next to the menu button, with a 44px touch target; remove it from the mobile menu
- [x] 1.3 Tighten link spacing between 1024px and 1279px so the switcher is never clipped
- [x] 1.4 Remove the unused `menu` variant of `LanguageSwitcher`

## 2. Tests

- [x] 2.1 Update unit tests for the switcher and the mobile menu
- [x] 2.2 E2E: switcher is rightmost and outside the links at 1024px and 1280px (signed-in admin)
- [x] 2.3 E2E: switcher sits next to the menu button at 375px, works without opening the menu, and is not repeated in it
- [x] 2.4 Check desktop and mobile in the browser
