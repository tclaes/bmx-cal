// The app runs in the browser by default: the build writes 200.html, which Netlify serves for
// every address that has no file of its own (static/_redirects). Public content pages opt in to
// prerendering in their own +page.ts (ssr and prerender on), so they are real HTML files.
export const ssr = false;
