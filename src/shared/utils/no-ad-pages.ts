// Utility and sign-in screens with no publisher content: search engines must not index them.
const NOT_INDEXED_PAGES = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/profile',
  '/team-manager',
  '/admin',
  '/admin/login',
  '/report-bug',
]);

// AdSense must not serve ads on those, nor on the calendar builder.
const NO_AD_PAGES = new Set([...NOT_INDEXED_PAGES, '/my-events']);

// News article pages have no publisher content for ads.
const NO_AD_PAGE_PREFIXES = ['/news/'];

/** True for a page that gets `<meta name="robots" content="noindex">`. */
export function shouldNotIndex(path: string): boolean {
  return NOT_INDEXED_PAGES.has(path);
}

/** True for a page that gets `<meta name="google" content="noad">`. */
export function shouldSuppressAds(path: string): boolean {
  return NO_AD_PAGES.has(path) || NO_AD_PAGE_PREFIXES.some((prefix) => path.startsWith(prefix));
}
