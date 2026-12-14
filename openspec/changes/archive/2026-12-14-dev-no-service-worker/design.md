# Design

## Where the dev check lives

- The page decides with `import.meta.env.DEV`, which is true only on the Vite dev server. `vite preview` serves the stamped production build, so it keeps the worker.
- The worker decides with its own cache name: if the build did not replace `__APP_VERSION__`, it is running from the dev server. The comparison string is split (`'__APP_' + 'VERSION__'`) so the build step, which replaces every occurrence, leaves it alone.

## Why both

The page-side check alone cannot fix a browser that already has the stale worker: that worker serves the old cached `main.ts`, which never runs the new code. Browsers check `sw.js` itself against the network on every registration, so changing `sw.js` is the one path that reaches those browsers. The page-side check then keeps the worker from coming back.

## Reload

The self-removing worker navigates open tabs to their own URL once after unregistering. The reloaded page is no longer controlled (the registration is uninstalling), and the new `main.ts` does not register again, so it cannot loop.
