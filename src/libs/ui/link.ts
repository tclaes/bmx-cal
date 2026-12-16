import { isPlainLeftClick } from '@shared/utils';

/** True for a link that leaves the app: an absolute URL (`https:`, `mailto:`) or a protocol-relative one. */
export function isExternalHref(href: string): boolean {
  return /^([a-z][a-z\d+.-]*:|\/\/)/i.test(href);
}

/**
 * Follows an in-app link without a full page load. The router (navaid) listens to
 * history.pushState, so this navigates client-side without the ui library importing the router.
 * Modified and middle clicks, clicks a handler already prevented and links that leave the app
 * are left to the browser.
 */
export function followInternalLink(e: MouseEvent, href: string): void {
  if (e.defaultPrevented || !isPlainLeftClick(e) || isExternalHref(href)) return;
  e.preventDefault();
  // Same as the router: following a link to the current page replaces the entry instead of adding one.
  const current = location.pathname + location.search;
  if (href === current) {
    history.replaceState(href, '', href);
    return;
  }
  history.pushState(href, '', href);
}
