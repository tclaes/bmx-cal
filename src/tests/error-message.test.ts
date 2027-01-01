import { afterEach, describe, expect, it } from 'vitest';
import { toUserMessage } from '../shared/utils/error-message';
import { locale } from '../i18n';
import { en } from '../i18n/locales/en';
import { nl } from '../i18n/locales/nl';

describe('toUserMessage', () => {
  afterEach(() => locale.show('en'));

  it('shows a known error in the selected language', () => {
    locale.show('nl');
    expect(toUserMessage(new Error('TypeError: Failed to fetch'), 'x')).toBe(nl.errors.network);
    locale.show('en');
    expect(toUserMessage(new Error('Invalid login credentials'), 'x')).toBe(en.errors.badLogin);
  });

  it('never shows an unknown error text', () => {
    expect(toUserMessage(new Error('relation "events" does not exist'), 'fallback')).toBe('fallback');
  });
});
