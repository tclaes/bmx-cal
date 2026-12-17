import type { LinkItem } from '@types';
import type { Translations } from '../i18n';

export type NavLabelKey = keyof Translations['nav'];

/** A main navigation link. `access` is the same rule as the link's route; a unit test keeps the two in step. */
export type NavItem = LinkItem<NavLabelKey> & {
  /** Also active on routes under this prefix (e.g. event detail pages). */
  matchPrefix?: string;
};

/** Page links in the main navigation, in display order. Sign in / sign out follow them. */
export const navItems: readonly NavItem[] = [
  { id: 'events', labelKey: 'events', href: '/', matchPrefix: '/events/' },
  { id: 'my-calendar', labelKey: 'myCalendar', href: '/my-events' },
  { id: 'news', labelKey: 'news', href: '/news' },
  { id: 'admin', labelKey: 'admin', href: '/admin', access: 'admin' },
  { id: 'team-manager', labelKey: 'teamManager', href: '/team-manager', access: 'teamManager' },
  { id: 'profile', labelKey: 'profile', href: '/profile', access: 'authenticated' },
];
