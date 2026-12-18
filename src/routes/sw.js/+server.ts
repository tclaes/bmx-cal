import { version } from '$app/env';

// Installed apps registered their service worker at /sw.js before the move to SvelteKit, and
// their push subscriptions belong to that registration. So /sw.js stays the registered worker:
// it loads the one SvelteKit builds from src/service-worker. The version makes every release's
// /sw.js byte-different, so browsers always pick up a new worker.
// The dev server answers /sw.js itself with a worker that removes itself (vite.config.ts).
export const prerender = true;

export function GET(): Response {
  return new Response(`importScripts('/service-worker.js?v=${encodeURIComponent(version)}');\n`, {
    headers: { 'content-type': 'text/javascript' },
  });
}
