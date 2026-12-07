import type { Translations } from '../i18n';
import { isAccessGranted, type AccessRule } from '../router';

export type NavLabelKey = keyof Translations['nav'];

export interface NavItem {
  path: string;
  labelKey: NavLabelKey;
  /** Same rule as the item's route; a unit test keeps the two in step. */
  access?: AccessRule;
  /** Also active on routes under this prefix (e.g. event detail pages). */
  matchPrefix?: string;
}

/** Page links in the main navigation, in display order. Sign in / sign out follow them. */
export const navItems: readonly NavItem[] = [
  { path: '/', labelKey: 'events', matchPrefix: '/events/' },
  { path: '/my-events', labelKey: 'myCalendar' },
  { path: '/news', labelKey: 'news' },
  { path: '/admin', labelKey: 'admin', access: 'admin' },
  { path: '/team-manager', labelKey: 'teamManager', access: 'teamManager' },
  { path: '/profile', labelKey: 'profile', access: 'authenticated' },
];

export function visibleNavItems(user: Parameters<typeof isAccessGranted>[1]): NavItem[] {
  return navItems.filter((item) => isAccessGranted(item.access, user));
}

export function isNavItemActive(item: NavItem, route: string): boolean {
  return route === item.path || (item.matchPrefix !== undefined && route.startsWith(item.matchPrefix));
}
