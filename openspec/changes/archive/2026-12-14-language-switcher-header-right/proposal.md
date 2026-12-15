# Proposal

## Why

The language switcher sat inside the main nav list as its last item, so it read as one more page link instead of a site-wide setting. Below 1024px it was only reachable inside the mobile menu, so switching language took an extra tap. Tracks GitHub issue #156.

## What Changes

- The switcher leaves `.nav-links` and gets its own slot at the right edge of the header bar, set apart from the links (and the sign-in/sign-out link) by a thin vertical divider. It stays vertically centred, as before.
- Below 1024px the switcher stays in the bar, between the logo and the menu button, with a 44px touch target. The mobile menu no longer contains it, so there is one control at every width.
- Between 1024px and 1279px the link spacing tightens so the switcher stays inside the bar when a signed-in admin sees every link (it was partly clipped at 1024px before).
- `LanguageSwitcher` drops its unused `menu` variant (label and full language names); the compact select (EN/NL/FR, full name as tooltip) is its only form. Switching works as before.

## Capabilities

### Modified Capabilities

- `language-switch`: where the select is shown.
- `site-navigation`: the mobile-menu scenario no longer names the language switcher.

## Impact

- `src/layout/Navigation.svelte`, `src/layout/MobileMenu.svelte`, `src/layout/LanguageSwitcher.svelte`
- `src/tests/language-switcher.test.ts`, `src/tests/mobile-menu.test.ts`
- `e2e/specs/site-navigation.spec.ts`, `e2e/specs/site-navigation.mobile.spec.ts`
- `--header-height` is still measured from the bar row; the switcher is inside it.
