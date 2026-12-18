// Phase 1 of the SvelteKit migration: the app runs in the browser only, as before. The build
// writes 200.html, which Netlify serves for every address (static/_redirects).
export const ssr = false;
