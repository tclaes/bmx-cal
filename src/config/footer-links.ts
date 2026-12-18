import type { LinkItem } from '@types';
import type { Translations } from '../i18n';

export type FooterLabelKey = keyof Translations['footer'];
export type FooterLink = LinkItem<FooterLabelKey>;

/**
 * Footer page links in display order. The footer renders the regular links, then its actions
 * (cookie settings, version check), then the highlighted links.
 */
export const footerLinks: readonly FooterLink[] = [
  { id: 'about', labelKey: 'about', href: '/about' },
  { id: 'guide', labelKey: 'guide', href: '/guide' },
  { id: 'news', labelKey: 'news', href: '/news' },
  { id: 'get-in-touch', labelKey: 'getInTouch', href: '/get-in-touch' },
  { id: 'report-bug', labelKey: 'reportBug', href: '/report-bug' },
  { id: 'privacy', labelKey: 'privacy', href: '/privacy-policy' },
  { id: 'terms', labelKey: 'terms', href: '/terms' },
  { id: 'support', labelKey: 'support', href: 'https://ko-fi.com/bmxcalendar', external: true, variant: 'highlight' },
];
