## Environment Variables

All variables are stored in `.env` (gitignored). The build needs the two Supabase variables too: prerendering runs the app's modules (CI builds with dummy values).

| Variable | Required | Purpose |
|----------|----------|---------|
| `VITE_SUPABASE_URL` | Yes | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anon (public) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Scripts only | Supabase service role key (server-side only, never exposed to client) |
| `VITE_GA_MEASUREMENT_ID` | No | Google Analytics measurement ID. When empty, the build removes the GA config from the HTML (`src/hooks.server.ts`), `gtag.js` is never loaded (`src/shared/utils/third-party-scripts.ts` loads it after page load otherwise) and no analytics is sent. Events and the GA setup for signups: `docs/analytics.md` |
| `VITE_ADSENSE_SLOT_HOME_SIDEBAR` | No | AdSense ad unit id for the home page sidebar ad (from 1024px, 300×250). When empty, that ad never shows. See `docs/ads.md` |
| `VITE_ADSENSE_SLOT_HOME_LIST` | No | AdSense ad unit id for the ad in the home page race list (below 1024px). When empty, that ad never shows. See `docs/ads.md` |
| `VITE_VAPID_PUBLIC_KEY` | No | Web push public key. When empty, `push.service.ts` falls back to the built-in production key |

For running the app against a local, seeded Supabase (generated `.env.e2e.local`), see `docs/test-env.md`.

For the production values on Netlify, see `docs/deploy.md`.
