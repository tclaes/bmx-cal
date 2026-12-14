# Proposal

## Why

On the Vite dev server (`npm run dev`) the app registers `public/sw.js` like in production. There the file is served unstamped, so its cache is always `bmx-calendar-__APP_VERSION__` and is never renewed. The worker serves every non-page request cache first, and Vite's dev modules (`/src/main.ts`, `/src/App.svelte`, ...) have no hashed names. After the first visit a reload keeps showing old code, even after an edit or a branch switch. Tom ran into this while testing PR #165.

## What Changes

- `src/main.ts` registers the service worker only in a production build. On the dev server it registers nothing and removes any worker and `bmx-calendar-*` caches left by an earlier dev session (`setupServiceWorker` in `src/shared/utils/service-worker.ts`).
- `public/sw.js` detects that it is served unstamped (the build did not replace the version placeholder). It then caches nothing, does not answer requests, and on activation deletes its caches, unregisters itself and reloads open tabs. This heals a browser that already has the stale worker: the old cached `main.ts` still registers `/sw.js`, and because the file is now byte-different the browser installs the self-removing version.
- Production builds (`npm run build`, `npm run preview`, deploys) behave as before.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `local-dev-environment`: adds that the dev server runs without a service worker.

## Impact

- Code: `src/main.ts`, new `src/shared/utils/service-worker.ts`, `public/sw.js`; tests in `src/tests/service-worker-setup.test.ts` and `src/tests/pwa-functionality.scan.test.ts`.
- Behaviour: offline support and push notifications cannot be tried on `npm run dev`; use `npm run preview:build` for that.
- Docs: `docs/test-env.md`, `docs/releases.md`.
