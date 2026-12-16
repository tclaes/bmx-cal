# Design

## Context

- The home page (`/`, `CalendarView.svelte`) is a race list: a hero card for the next race, then "Then" (upcoming races) and "Previous races" grouped by year (`EventList.svelte`). Below 1024px the filters sit above the list and a sign-up card (`AccountCTA`) shows under the hero for signed-out visitors. From 1024px there is a sticky 360px sidebar on the right with the sign-up card, filters and the subscribe block.
- The app is dark-only ("Startlicht": dark surfaces, cyan + orange) and mobile-first; touch targets are at least 44px.
- Consent today: a custom banner (`CookieConsent.svelte`, `cookie-consent.ts`) stores `analytics` and `ads` in localStorage and pushes Google Consent Mode v2 updates. `index.html` sets the Consent Mode defaults (all denied) inline.
- Scripts today (`third-party-scripts.ts`): gtag.js loads after page load for everyone; `adsbygoogle.js?client=ca-pub-4950654000854684` loads after page load on **every page** for visitors with `ads: granted`, signed-in users included. The code has no `<ins class="adsbygoogle">` units, so any ad that shows today comes from Auto ads in the AdSense dashboard (if it is on).
- Fixed bottom UI already exists: the cookie banner, the install prompt and the update prompt.

## Placement options

Each option assumes manual ad units (see Decisions) and one ad per screen layout to start with.

### Option A: In-feed unit in the race list

```
┌ mobile ───────────────┐      ┌ desktop ───────────────────────────┐
│ [filters ▾]           │      │ HERO next race          │ sign-up  │
│ HERO  next race       │      │ THEN                    │ filters  │
│ [sign-up card]        │      │  race row               │ subscribe│
│ THEN                  │      │  race row               │          │
│  race row             │      │  race row               │          │
│  race row             │      │ ┌ Advertisement ──────┐ │          │
│  race row             │      │ │ in-feed ad          │ │          │
│ ┌ Advertisement ────┐ │      │ └─────────────────────┘ │          │
│ │ in-feed ad        │ │      │  race row               │          │
│ └───────────────────┘ │      │  ...                    │          │
│  race row ...         │      └─────────────────────────┴──────────┘
└───────────────────────┘
```

One AdSense **in-feed** unit after the 3rd upcoming race, on every screen width.

- Mobile: good; it is where visitors look, and in-feed ads can be styled (font, colours) in the AdSense dashboard to sit on the dark list.
- CLS: medium risk. In-feed heights vary; the slot must reserve a fixed height. After the 3rd row it is usually below the first screen on phones, so a late fill does not move what the visitor sees.
- Risk: an ad that looks like a race row can be mistaken for one. It needs a clear label and its own frame, and must never look clickable as a race.
- Performance: one unit, loaded after idle.

### Option B (recommended): Desktop sidebar unit + one mobile in-list unit

```
┌ mobile ───────────────┐      ┌ desktop ───────────────────────────┐
│ [filters ▾]           │      │ HERO next race          │ sign-up  │
│ HERO  next race       │      │ THEN                    │ filters  │
│ [sign-up card]        │      │  race row               │ subscribe│
│ THEN                  │      │  race row               │┌Advert.─┐│
│  race row × 5         │      │  race row               ││ 300×250││
│ ┌ Advertisement ────┐ │      │  race row               │└────────┘│
│ │ responsive ad     │ │      │  ...                    │          │
│ └───────────────────┘ │      └─────────────────────────┴──────────┘
│  race row ...         │
└───────────────────────┘
```

From 1024px, a 300×250 display unit at the bottom of the right sidebar, under the subscribe block. Below 1024px (no sidebar), one responsive display unit in the list after the 5th upcoming race. Only the slot for the current layout is rendered, so a visitor never loads two.

- Mobile: one unit, below the first screen, after the visitor has seen the next race and a few more.
- Desktop: the sidebar is a natural "side" place; the race list stays uninterrupted. The sidebar is sticky, so the ad stays in view while scrolling (allowed: AdSense permits sticky vertical ads in a desktop sidebar). The sidebar must still fit the viewport with the ad; if it does not on short screens, the ad goes un-sticky (or is left out) there.
- CLS: low. A fixed 250px box in the sidebar never moves the list; the mobile slot reserves its height and sits below the fold.
- Dark theme: display ads can't be themed; the slot gives them a dark frame with the label, so a bright ad looks contained rather than dropped in.
- Trade-off: a little more code than A (two slot positions, one per layout).

### Option C: Sticky footer (anchor) ad

```
┌ mobile ───────────────┐
│ HERO next race        │
│ THEN ...              │
│                       │
├───────────────────────┤
│ Advertisement  [×]    │  ← fixed to the bottom
└───────────────────────┘
```

A fixed bar at the bottom of the screen (AdSense anchor ad or a manual sticky unit).

- Revenue: usually the highest viewability.
- Mobile: takes up to 30% of a small screen permanently, and collides with the cookie banner, the install prompt, the update prompt and the iOS home indicator / safe area. In the installed PWA it feels like a native app with a banner glued on.
- CLS: none if it overlays, but it covers content; padding the page for it adds complexity.
- Policy: AdSense allows only one sticky horizontal ad, it must not cover content and must be closable.
- Not recommended for a small, fast, community app; it conflicts with "simple and fast".

### Option D: One unit between list sections

```
│  last upcoming race   │
│ ┌ Advertisement ────┐ │
│ │ display ad        │ │
│ └───────────────────┘ │
│ PREVIOUS RACES        │
│  2026 ...             │
```

One responsive unit between "Then" (upcoming) and "Previous races".

- Least intrusive: it never interrupts the upcoming races and never loads in the first screen.
- Viewability: low; with 30+ upcoming races most visitors never scroll that far, so it earns little.
- CLS: none for the visitor; it is far below the fold.
- A safe first step if the maintainer wants to start very cautiously, and easy to move to B later.

### Comparison

| | A In-feed | B Sidebar + mobile in-list | C Sticky footer | D Between sections |
|---|---|---|---|---|
| Mobile experience | OK, interrupts list | Good, one unit below fold | Poor, always covers screen | Very good |
| Desktop experience | Interrupts list | Good, side rail | Poor | Very good |
| CLS risk | Medium | Low | Low (overlay) | None |
| Clash with fixed UI | No | No | Yes (banner, prompts) | No |
| Viewability / revenue | Medium-high | Medium-high | High | Low |
| Effort | Low | Medium | Medium | Low |

**Decided (maintainer, 2026-12-16): Option B.** Recommended because it keeps the race list clean on desktop, shows one well-placed unit on phones, has the lowest layout-shift risk of the options that earn anything, and never fights the existing bottom UI.

## Decisions

- **Manual ad units, Auto ads off.** Auto ads decide placement themselves (including anchor and vignette ads) on every page where the script runs, which conflicts with "home page only" and with CLS control. The maintainer turns Auto ads off in the AdSense dashboard; the code places `<ins class="adsbygoogle">` units with slot ids.
- **Who sees ads.** A slot renders only when all are true: the app runs in a browser tab, not as the installed PWA (`matchMedia('(display-mode: standalone)')` and iOS `navigator.standalone` are false; decided by the maintainer, 2026-12-16), the route is `/`, the sign-in state has finished loading (`$authStore.loading === false`) and there is no user, the visitor granted ad consent, the `home_ads` flag is on, the build is a production build, and the slot id env var for that position is set. Anything unknown counts as "no ads" (fail closed, like feature flags).
- **No AdSense script for signed-in users.** `startThirdPartyScripts` / `onConsentChange` no longer load AdSense site-wide. The `AdSlot` component loads the script (via the existing `whenPageLoaded` + `loadScript`) when the first slot mounts, then pushes `(adsbygoogle = window.adsbygoogle || []).push({})` once for its own `<ins>`.
- **Signing in or out on the page.** When a visitor signs in, the slots unmount at once. The already-loaded script stays until the next full page load, but with Auto ads off and no `<ins>` units it shows nothing. Signing out shows the slots again without a reload.
- **SPA navigation.** Leaving `/` unmounts the slots; coming back mounts fresh `<ins>` elements, which AdSense needs (an `<ins>` can be filled only once).
- **Reserved space.** Each slot has a fixed `min-height` per layout (sidebar: 250px + label; mobile: a fixed responsive height, e.g. 280px + label) set through CSS custom properties, so a late ad never pushes content. An unfilled slot (`data-ad-status="unfilled"`) collapses only when it is below the viewport; when it is in view, it stays as an empty framed box to avoid a shift.
- **Label and theme.** Every slot shows a small "Advertisement" label (i18n nl "Advertentie", fr "Publicité", en "Advertisement") in muted text above a frame on `--color-bg-secondary`-style surface tokens, with no hardcoded colours (stylelint). The frame is not a link and has no hover state, so it never reads as a race row.
- **Feature flag `home_ads`, off by default**, read from the existing feature-flag store; an admin turns ads on and off without a deploy.
- **Slot ids in env vars** (`VITE_ADSENSE_SLOT_HOME_SIDEBAR`, `VITE_ADSENSE_SLOT_HOME_LIST`), documented in `docs/env.md`. The publisher id stays in `third-party-scripts.ts` (`ADSENSE_CLIENT`). Development and preview builds without slot ids show no ads.
- **Accessibility.** The slot is a `<aside aria-label="Advertisement">` (translated) so screen readers can skip it; it adds no tab stop of its own.

## Consent and the EEA CMP requirement

Belgium is in the EEA. Since January 2024 Google requires publishers that serve AdSense ads to users in the EEA, the UK and Switzerland to use a **Google-certified CMP integrated with the IAB TCF** ([AdSense help](https://support.google.com/adsense/answer/13554116)). The custom banner sets Consent Mode signals but does not produce a TCF consent string and is not certified, so Google would serve few or no ads to Belgian visitors with it.

**Decided (maintainer, 2026-12-16): Google's Privacy & messaging CMP.**

Consequences of that choice:

- The custom banner (`CookieConsent.svelte`, the accept/reject logic in `cookie-consent.ts`) is replaced by Google's consent message for all visitors, because it also has to drive GA's Consent Mode; there should be one consent prompt, not two.
- The inline Consent Mode defaults in `index.html` stay (all denied); the CMP sends the updates for `analytics_storage`, `ad_storage`, `ad_user_data` and `ad_personalization`.
- The CMP script loads for every visitor, signed in or not, after the page has loaded (like gtag.js today). AdSense itself still only loads for signed-out visitors on `/`.
- The footer "cookie settings" link opens Google's revocation message (`googlefc.showRevocationMessage()`) instead of the custom banner.
- The message is themed in the AdSense dashboard (dark background, cyan accent) and offered in nl, fr and en.
- Our ad gate reads consent from the CMP (Consent Mode / TCF API `__tcfapi`) instead of localStorage `bmx-cookie-consent`.

Options considered:

1. **Google's Privacy & messaging CMP (chosen).** Free, certified, set up in the AdSense dashboard, loads with the AdSense/Funding Choices script and sets Consent Mode for GA too. The custom banner is removed for ads; GA's Consent Mode is driven by the CMP. Downside: less control over the look of the consent message (it can be themed in the dashboard, but not with our tokens), and one more Google script on the first visit.
2. **A third-party certified CMP** (e.g. Cookiebot, Usercentrics, CookieYes). More styling control and multi-vendor support, but usually paid above a traffic tier, and another vendor in the privacy policy.
3. **Keep the custom banner.** No extra work, but ads in the EEA will be limited or not served at all; only worth it to test the layout.

Whichever CMP is chosen, the existing guarantees stay: nothing ad-related loads before consent, the Consent Mode defaults stay inline in `index.html`, and the footer link to change cookie settings keeps working.

## Performance

- AdSense adds a large script and an iframe per unit. Loading after the page's `load` event and an idle moment (as today) keeps it off the first render and LCP.
- Only one unit per layout limits main-thread work (INP) on cheap phones.
- Lighthouse CI on `/` runs without consent and without slot ids, so the score gate keeps measuring the app without ads. That also means CI does not catch an ad-related regression; check CLS manually on a production build with consent before turning the flag on.

## Risks

- **Revenue is small** at this traffic; the work should stay small and easy to turn off (flag).
- **Ad content** cannot be fully controlled; the maintainer can block categories (e.g. gambling) in the AdSense dashboard.
- **Ad blockers** hide the units; the reserved box then stays empty. Acceptable, or collapse when the script fails to load.
- **Policy**: ads must not be placed where they can be mistaken for content or near interactive elements that cause accidental clicks (keep distance from the save star and race rows).

## Open Questions

1. ~~**Placement**~~: decided, Option B (desktop sidebar 300×250 + one mobile in-list unit after the 5th upcoming race).
2. ~~**CMP**~~: decided, Google Privacy & messaging, replacing the custom banner.
3. ~~**Auto ads**~~: status unknown (maintainer, 2026-12-16). Task 1.1 checks it in the AdSense dashboard and turns it off before the flag goes on; if it was on, ads may already show on every page to visitors who accepted ad cookies, signed in or not.
4. ~~**Installed app**~~: decided, no ads in the installed app (standalone display mode), only in the browser.
5. ~~**Ad categories**~~: the maintainer picks the blocked categories in the AdSense dashboard at rollout (task 1.4); suggested: gambling, dating, alcohol.
6. ~~**Rollout**~~: decided, check first: after the release, turn `home_ads` on briefly on production, check CLS, label and placement on a phone and a desktop with consent, then leave it on for everyone (or turn it off and fix).

All open questions are answered.
