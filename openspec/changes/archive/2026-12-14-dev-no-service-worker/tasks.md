# Tasks

## 1. Implementation

- [x] 1.1 Add `setupServiceWorker(isDev)` in `src/shared/utils/service-worker.ts` and call it from `src/main.ts` with `import.meta.env.DEV`; verify with `src/tests/service-worker-setup.test.ts`
- [x] 1.2 Make `public/sw.js` remove itself when served unstamped; verify with `src/tests/pwa-functionality.scan.test.ts` (dev worker caches nothing, answers nothing, deletes its caches, unregisters and reloads; stamped worker unchanged)

## 2. Docs and verification

- [x] 2.1 Update `docs/test-env.md` and `docs/releases.md`
- [x] 2.2 Run `npm run check`, `stylelint`, `sheriff`, `npm test`, `npm run build`, `npm run test:e2e:mock`
