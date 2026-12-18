import type { NavItem } from '@config';

/** Is this nav link the current page: its own route, or a route under its `matchPrefix`? */
export function isNavItemActive(item: NavItem, route: string): boolean {
  return route === item.href || (item.matchPrefix !== undefined && route.startsWith(item.matchPrefix));
}
