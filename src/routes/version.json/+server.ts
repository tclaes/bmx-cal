import release from '@config/release.json';

// Written to build/version.json at build time. The update checks compare the running bundle
// with it (src/libs/core/stores/pwa.store.ts), and the release workflow reads its notes.
export const prerender = true;

export function GET(): Response {
  return Response.json({ ...release, builtAt: new Date().toISOString() });
}
