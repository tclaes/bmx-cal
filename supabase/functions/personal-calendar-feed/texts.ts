// Text the personal feed adds around the races, per language. Deno cannot import the app's
// i18n modules, so it lives here; src/tests/personal-calendar-feed.test.ts checks every language.
// No imports and no Deno globals, so Node tests can load it.

export const FEED_LOCALES = ['nl', 'fr', 'en'] as const;
export type FeedLocale = (typeof FEED_LOCALES)[number];

export interface FeedTexts {
  calendarName: string;
  calendarDescription: string;
  cancelledPrefix: string;
}

export const FEED_TEXTS: Record<FeedLocale, FeedTexts> = {
  nl: {
    calendarName: 'BMX Kalender – Mijn wedstrijden',
    calendarDescription: 'BMX-wedstrijden van bmxkalender.be',
    cancelledPrefix: 'AFGELAST: ',
  },
  fr: {
    calendarName: 'BMX Kalender – Mes courses',
    calendarDescription: 'Courses BMX de bmxkalender.be',
    cancelledPrefix: 'ANNULÉ : ',
  },
  en: {
    calendarName: 'BMX Kalender – My races',
    calendarDescription: 'BMX races from bmxkalender.be',
    cancelledPrefix: 'CANCELLED: ',
  },
};

/** The texts for a stored locale; Dutch, as the public feed, for anything unexpected. */
export function feedTexts(locale: string): FeedTexts {
  return FEED_TEXTS[locale as FeedLocale] ?? FEED_TEXTS.nl;
}
