# Ads

The home page (`/`) can show Google AdSense ads to visitors who are not signed in. Everything else (other pages, signed-in users, the installed app, emails, push, the iCal feeds) has no ads. The design and the options considered are in the archived OpenSpec change `show-ads-on-home`; the rules are in `openspec/specs/advertising/spec.md`.

## Who sees an ad

`homeAdSlots` (`src/libs/core/stores/ads.store.ts`) gives the AdSense unit id per position, or an empty string where no ad may show. A slot renders only when all of these hold (`homeAdsAllowed`), and anything unknown counts as "no":

- a production build (`GOOGLE_ADS_BUILD` in `src/config/third-party.ts`; the mocked e2e suite runs the dev server in mode `ads-e2e` to count as one);
- a browser tab, not the installed app (`isInstalledApp`: `display-mode: standalone` or iOS `navigator.standalone`);
- the sign-in state has loaded and there is no user;
- the visitor allowed ads in Google's consent message (`adConsent`, below);
- the `home_ads` feature flag is on;
- the unit id env var for that position is set (`VITE_ADSENSE_SLOT_HOME_SIDEBAR`, `VITE_ADSENSE_SLOT_HOME_LIST`, see `docs/env.md`).

An ad also only stands next to races, never next to a spinner, an error or an empty list: the sidebar slot waits until the list shows at least one race (`showsRaces` in `CalendarView.svelte`), and the slot in the list follows a race. The races baked into the page at build time count as races.

Signing in removes the slots at once; signing out brings them back without a reload.

## Where

One ad per layout (`CalendarView.svelte`, `EventList.svelte`):

- From 1024px: a 300×250 unit at the bottom of the right sidebar, under the subscribe block. With the ad the sidebar is about 820px tall, so below 960px of screen height it scrolls with the page instead of staying sticky.
- Below 1024px: one full-width unit, 280px high, in the race list after the 5th upcoming race (after the last one when there are fewer).

`src/shared/AdSlot.svelte` is the slot: an `<aside>` named "Advertisement" (translated), a label and a dark dashed frame that never looks like a race row, and an `<ins class="adsbygoogle">` with a fixed size, so a late ad never moves the page. When AdSense has no ad (`data-ad-status="unfilled"`), the slot collapses only if it is below the screen; in view it stays an empty box.

## Scripts

- Google's consent message (`CONSENT_SRC`, `fundingchoicesmessages.google.com/i/pub-…`) and GA load for every visitor after the page has loaded (`startThirdPartyScripts`, called from `AppLayout.svelte`).
- AdSense (`adsbygoogle.js`) loads only when the first slot mounts (`loadAdSense`), so signed-in users and other pages never download it. Leaving `/` unmounts the slots; coming back mounts fresh `<ins>` elements, because AdSense fills an element only once.

## Consent

Google's Privacy & messaging is the consent management platform (certified for the IAB TCF, which Google requires for ads in the EEA, the UK and Switzerland). It replaced the custom cookie banner and drives GA's Consent Mode too. The inline Consent Mode defaults in `index.html` (all denied) stay.

- `adConsent` (`src/shared/utils/google-consent.ts`) asks the TCF API (`__tcfapi`) through `googlefc.callbackQueue` once the CMP has loaded, and follows later changes. Ads count as allowed when the visitor answered and consented to purpose 1 (store and/or access information on a device), or when GDPR does not apply to them.
- The footer's *Cookie settings* button calls `googlefc.showRevocationMessage()` (`openPrivacySettings`).
- When the CMP does not load (an ad blocker, or no message published), nobody has consent: no ads, and GA stays cookieless.

## Setup in the AdSense dashboard (outside the repo)

1. **Auto ads off** for the whole site (Ads > By site). Auto ads would place ads on every page where AdSense runs.
2. **Ad units**: create two display units (one 300×250 for the sidebar, one responsive for the list) and put their ids in the Netlify env vars above (production only).
3. **Privacy & messaging > European regulations**: create and publish the message for bmxkalender.be (EEA, UK, Switzerland), dark style with the cyan accent, in Dutch, French and English. Turn on *Consent mode* in its settings, so GA gets the visitor's choice.
4. **Blocking controls**: block the sensitive categories you don't want (suggested: gambling, dating, alcohol).

Check the message on any page, signed in or not, with `?fc=alwaysshow&fctype=gdpr` in the URL (in a private window).

## Turning ads on and off

Turn the `home_ads` flag on or off in the admin panel (Feature flags); no deploy needed. Rollout: turn it on briefly on production, check on a phone and a desktop (with consent) that the ad is labelled, placed right and moves nothing, and that signed-in users and the installed app show no ads; then leave it on, or turn it off and fix.
