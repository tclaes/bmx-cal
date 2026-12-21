import { describe, it, expect } from 'vitest';
import { languageEntries, localeOfPath, localizedPath, unlocalizedPath } from '../i18n';

describe('language in the address', () => {
  it.each([
    ['/', 'nl'],
    ['/faq', 'nl'],
    ['/fr', 'fr'],
    ['/fr/', 'fr'],
    ['/en/news/some-article', 'en'],
    ['/privacy-policy', null],
    ['/events/abc', null],
    ['/fr/my-events', null],
    ['/french', null],
    ['/nl/faq', null],
  ])('%s is in %s', (path, locale) => {
    expect(localeOfPath(path)).toBe(locale);
  });

  it.each([
    ['/', 'fr', '/fr'],
    ['/fr', 'nl', '/'],
    ['/en/tracks', 'fr', '/fr/tracks'],
    ['/news/a', 'en', '/en/news/a'],
    ['/my-events', 'fr', '/my-events'],
    ['https://ko-fi.com/bmxcalendar', 'fr', 'https://ko-fi.com/bmxcalendar'],
  ] as const)('%s in %s is %s', (path, locale, expected) => {
    expect(localizedPath(path, locale)).toBe(expected);
  });

  it('strips only a language prefix', () => {
    expect(unlocalizedPath('/en')).toBe('/');
    expect(unlocalizedPath('/en/faq')).toBe('/faq');
    expect(unlocalizedPath('/events/abc')).toBe('/events/abc');
  });

  it('prerenders every language', () => {
    expect(languageEntries()).toEqual([{}, { lang: 'fr' }, { lang: 'en' }]);
  });
});
