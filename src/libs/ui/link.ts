/** True for a link that leaves the app: an absolute URL (`https:`, `mailto:`) or a protocol-relative one. */
export function isExternalHref(href: string): boolean {
  return /^([a-z][a-z\d+.-]*:|\/\/)/i.test(href);
}
