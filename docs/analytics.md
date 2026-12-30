# Analytics

The app uses Google Analytics 4 (`VITE_GA_MEASUREMENT_ID`, see `docs/env.md`) with Consent Mode: every visitor is measured, but GA stores cookies only after they accept. For now our own cookie banner asks (see "Our own cookie banner" in `docs/ads.md`); Google's consent message (Privacy & messaging) takes over once Google serves it, and then sends the Consent Mode updates. That needs *Consent mode* turned on in the European regulations message's settings. Visitors who decline are sent as cookieless pings, so GA's numbers are lower than the real ones (and blocked entirely by ad blockers). For an exact count of accounts, look in Supabase Auth.

Nothing is sent in development or when `VITE_GA_MEASUREMENT_ID` is empty (previews and branch deploys).

## Events

| Event | When | Parameters | Code |
|-------|------|------------|------|
| `page_view` | The first page of a visit and every address change | None of our own | Sent by GA itself, see below |
| `sign_up` | An account was created on `/register` | `method`: `email` | `trackSignUp` in `src/features/auth/RegisterPage.svelte` |

`sign_up` is GA4's recommended event name, so GA shows it in its standard reports. No user id, email or other personal data is sent with it.

### Page views

GA sends all page views, the app sends none:

- **First page:** the `gtag('config', …)` call in `src/app.html`. Do not add `send_page_view: false` there. A second `config` call for the same id does not send a page view, so the first page of every visit went uncounted until this was removed (found 2026-12-22).
- **Later pages:** GA's own measurement of address changes. This needs *Page changes based on browser history events* to stay on, in the GA4 property under Admin > Data streams > the web stream > Enhanced measurement > Page views > advanced settings. A `page_view` event from the app as well would count these pages twice.

GA reports the address with its query string, but without the part after `#`. A page that gets a secret in the query string must take it out of the address before GA loads, as `ResetPasswordPage.svelte` does.

## Following new signups in GA

One-time setup in the GA4 property (needs Editor access):

1. **Mark `sign_up` as a key event** (done on 2026-12-16): Admin > Data display > Events > Create event. Enter `sign_up` as the event name, turn on *Mark as key event*, choose *Don't set a default key event value* (GA preselects a value of 1 USD) and keep the counting method *Once per event*. Under *Choose how to create an event* pick *Create with code* (the app already sends it) and click Create. This works before the first `sign_up` arrives: it then shows on the *Key events* tab of Admin > Data display > Events with "No stream data detected" until the first one comes in (up to 24 hours later). The star next to it must stay on.
2. **Report**: Explore > Blank exploration. Add the dimension *Date* (or *Week*) and the metric *Key events* (or *Event count* filtered on *Event name* = `sign_up`). Put the dimension in Rows and the metric in Values, and set the date range to e.g. the last 90 days. Save it as "Signups".
3. **Quick check**: Reports > Engagement > Key events shows the `sign_up` count for the chosen period.

To test the event: on the production site, accept analytics cookies (cookieless pings may not show up), create an account, and look for `sign_up` in Reports > Realtime. For more detail, connect the site in Google Tag Assistant and watch Admin > Data display > DebugView.
