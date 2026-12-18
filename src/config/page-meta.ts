/** Title and description of a page, in its <head> (see src/layout/PageMeta.svelte). */
export interface PageMeta {
  title: string;
  description: string;
}

/** Page metadata by path, rendered by each page's PageMeta. Pages without an entry set their own title. */
export const pageMeta = {
  '/': {
    title: 'BMX Kalender - BMX events, races and competitions in Belgium',
    description:
      'Discover upcoming BMX races, cups and shows across Belgium. Browse the shared calendar by date, club or type, build a personal schedule and export it to your calendar app.',
  },
  '/my-events': {
    title: 'Create my BMX calendar - BMX Kalender',
    description:
      'Build a personal BMX season calendar: pick your races, export to Apple, Google or Outlook, and never miss a registration deadline.',
  },
  '/about': {
    title: 'About - BMX Kalender',
    description:
      'Learn about BMX Kalender, a community project for Belgian BMX events.',
  },
  '/guide': {
    title: 'BMX Racing Guide - BMX Kalender',
    description:
      'A complete beginner guide to BMX racing in Belgium: event types, categories, registration, equipment, and useful links.',
  },
  '/faq': {
    title: 'BMX Racing FAQ - BMX Kalender',
    description:
      'Frequently asked questions about BMX racing in Belgium: age requirements, costs, licensing, race format, and rankings.',
  },
  '/race-day': {
    title: 'Race Day Checklist - BMX Kalender',
    description:
      'Everything you need for a BMX race day: preparation checklist, race format, nutrition tips, and weather advice.',
  },
  '/tracks': {
    title: 'BMX Tracks in Belgium - BMX Kalender',
    description:
      'Discover BMX tracks across Belgium: locations, track features, and club information for over 15 circuits.',
  },
  '/news': {
    title: 'News & Updates - BMX Kalender',
    description:
      'Stay up to date with the latest features, improvements, and announcements from BMX Kalender.',
  },
  '/get-in-touch': {
    title: 'Get in touch - BMX Kalender',
    description:
      'Contact the BMX Kalender team for questions, feedback or partnerships.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy - BMX Kalender',
    description:
      'How BMX Kalender handles your personal data, cookies and advertising.',
  },
  '/terms': {
    title: 'Terms of Service - BMX Kalender',
    description:
      'The terms and conditions for using BMX Kalender.',
  },
} satisfies Record<string, PageMeta>;

export type MetaPath = keyof typeof pageMeta;
