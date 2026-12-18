import { describe, it, expect } from 'vitest';

import { navItems } from '@config';
import { isNavItemActive, visibleLinks, type AccessUser } from '@shared/utils';

const labels = (user: AccessUser) => visibleLinks(navItems, user, new Set()).map((i) => i.labelKey);
const byLabel = (key: string) => navItems.find((i) => i.labelKey === key)!;

describe('visible nav items', () => {
  it('shows only public links to a signed-out visitor', () => {
    expect(labels(null)).toEqual(['events', 'myCalendar', 'news']);
  });

  it('adds Profile for a signed-in user without a team', () => {
    expect(labels({ role: 'user', managedTeams: [] })).toEqual(['events', 'myCalendar', 'news', 'profile']);
  });

  it('adds Team manager for a team manager, but not Admin', () => {
    expect(labels({ role: 'user', managedTeams: ['team-1'] })).toEqual([
      'events',
      'myCalendar',
      'news',
      'teamManager',
      'profile',
    ]);
  });

  it('shows Admin, Team manager and Profile to an admin', () => {
    expect(labels({ role: 'admin', managedTeams: [] })).toEqual([
      'events',
      'myCalendar',
      'news',
      'admin',
      'teamManager',
      'profile',
    ]);
  });
});

describe('isNavItemActive', () => {
  it('marks Events active on the calendar and on event detail pages', () => {
    expect(isNavItemActive(byLabel('events'), '/')).toBe(true);
    expect(isNavItemActive(byLabel('events'), '/events/abc-123')).toBe(true);
    expect(isNavItemActive(byLabel('events'), '/news')).toBe(false);
  });

  it('marks only the matching link active on /news', () => {
    expect(navItems.filter((i) => isNavItemActive(i, '/news')).map((i) => i.labelKey)).toEqual(['news']);
  });

  it('marks no link active on a page without one', () => {
    expect(navItems.filter((i) => isNavItemActive(i, '/about'))).toEqual([]);
  });
});
