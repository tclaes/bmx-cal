import { browser } from '$app/env';

// Only the first load in the browser can be the start of a prerendered page.
let firstBrowserLoad = true;

/**
 * For the universal `load` of a page per item (a race, a news article): true while the browser
 * starts on the item's prerendered HTML, which holds the response the build read (SvelteKit
 * stores it in a `script[data-sveltekit-fetched]` tag). Not on the fallback page (200.html) or a
 * page rendered without it (the preview server renders addresses the build did not), and not for
 * a later load (a navigation in the app).
 */
export function startsOnPrerenderedPage(url: URL): boolean {
  if (!browser || !firstBrowserLoad) return false;
  firstBrowserLoad = false;
  return location.pathname === url.pathname && document.querySelector('script[data-sveltekit-fetched]') !== null;
}
