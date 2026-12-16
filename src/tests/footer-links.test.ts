import { describe, it, expect, vi } from 'vitest';

// routes.ts imports the calendar page, whose tree imports the router index, which reads routes:
// stub the page so routes.ts can load on its own.
vi.mock('@features/calendar/CalendarView.svelte', () => ({ default: {} }));

import { footerLinks, type FooterLink } from '@config';
import { isAccessGranted, visibleLinks } from '../shared/utils/permissions';
import { isAccessGranted as routerIsAccessGranted, routes } from '../router/routes';
import { en } from '../i18n/locales/en';
import { nl } from '../i18n/locales/nl';
import { fr } from '../i18n/locales/fr';
import type { LinkItem } from '../types';

const guest = null;
const member = { role: 'user', managedTeams: [] };
const manager = { role: 'user', managedTeams: ['team-1'] };
const admin = { role: 'admin', managedTeams: [] };
const noFlags = new Set<string>();

describe('footerLinks', () => {
  it('lists the footer pages in display order, with the support link last', () => {
    expect(footerLinks.map((l) => l.id)).toEqual([
      'about',
      'guide',
      'news',
      'get-in-touch',
      'report-bug',
      'privacy',
      'terms',
      'support',
    ]);
  });

  it('has unique ids', () => {
    const ids = footerLinks.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each([
    ['en', en],
    ['nl', nl],
    ['fr', fr],
  ])('has a %s label for every link', (_lang, locale) => {
    for (const link of footerLinks) {
      expect(locale.footer[link.labelKey], `${link.id}`).toEqual(expect.any(String));
      expect(locale.footer[link.labelKey].trim()).not.toBe('');
    }
  });

  const internal = footerLinks.filter((l) => !l.external);
  it.each(internal.map((l) => [l.href, l] as const))('%s is a route with the same access rule', (href, link) => {
    const route = routes.find((r) => r.path === href);
    expect(route).toBeDefined();
    expect(link.access ?? 'public').toBe(route!.access ?? 'public');
  });

  it('opens external links in a new tab with an absolute https URL', () => {
    const external = footerLinks.filter((l) => l.external || /^[a-z]+:/i.test(l.href));
    expect(external.length).toBeGreaterThan(0);
    for (const link of external) {
      expect(link.external).toBe(true);
      expect(link.href).toMatch(/^https:\/\//);
    }
  });

  it('shows every link to a signed-out visitor today', () => {
    expect(visibleLinks(footerLinks, guest, noFlags)).toEqual([...footerLinks]);
  });
});

describe('visibleLinks', () => {
  const links: LinkItem[] = [
    { id: 'public', labelKey: 'a', href: '/a' },
    { id: 'members', labelKey: 'b', href: '/b', access: 'authenticated' },
    { id: 'managers', labelKey: 'c', href: '/c', access: 'teamManager' },
    { id: 'admins', labelKey: 'd', href: '/d', access: 'admin' },
    { id: 'flagged', labelKey: 'e', href: '/e', featureFlag: 'new_page' },
    { id: 'flagged-members', labelKey: 'f', href: '/f', access: 'authenticated', featureFlag: 'new_page' },
  ];
  const ids = (user: Parameters<typeof visibleLinks>[1], flags: ReadonlySet<string> = noFlags) =>
    visibleLinks(links, user, flags).map((l) => l.id);

  it('hides links by access rule', () => {
    expect(ids(guest)).toEqual(['public']);
    expect(ids(member)).toEqual(['public', 'members']);
    expect(ids(manager)).toEqual(['public', 'members', 'managers']);
    expect(ids(admin)).toEqual(['public', 'members', 'managers', 'admins']);
  });

  it('shows flagged links only when their flag is enabled', () => {
    expect(ids(guest, new Set(['new_page']))).toEqual(['public', 'flagged']);
    expect(ids(member, new Set(['new_page']))).toEqual(['public', 'members', 'flagged', 'flagged-members']);
  });

  it('fails closed: flags that are off, unknown or not loaded hide the link', () => {
    expect(ids(admin, new Set(['other_flag']))).not.toContain('flagged');
    expect(ids(admin, noFlags)).not.toContain('flagged');
  });

  it('keeps the list order and the item type', () => {
    const typed: FooterLink[] = visibleLinks(footerLinks, admin, noFlags);
    expect(typed.map((l) => l.id)).toEqual(footerLinks.map((l) => l.id));
  });
});

describe('isAccessGranted', () => {
  it('is the same function the router uses', () => {
    expect(routerIsAccessGranted).toBe(isAccessGranted);
  });

  it.each([
    [undefined, guest, true],
    ['public', guest, true],
    ['authenticated', guest, false],
    ['authenticated', member, true],
    ['teamManager', member, false],
    ['teamManager', manager, true],
    ['teamManager', admin, true],
    ['admin', manager, false],
    ['admin', admin, true],
  ] as const)('%s for %o is %s', (access, user, expected) => {
    expect(isAccessGranted(access, user)).toBe(expected);
  });
});
