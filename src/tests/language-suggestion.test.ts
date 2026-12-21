import { describe, it, expect, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { get } from 'svelte/store';
import LanguageSuggestion from '../layout/LanguageSuggestion.svelte';
import { locale } from '../i18n';

// Which row shows is up to src/app.html and CSS (e2e/specs/language-urls.spec.ts); every row is in the page.
const row = (container: HTMLElement, lang: string) => container.querySelector<HTMLElement>(`aside[lang="${lang}"]`)!;

describe('LanguageSuggestion', () => {
  beforeEach(() => {
    localStorage.clear();
    locale.show('nl');
    document.documentElement.dataset.suggestLang = 'fr';
  });

  it('links the page in each other language, in that language', () => {
    const { container } = render(LanguageSuggestion, { path: '/faq' });
    expect([...container.querySelectorAll('a')].map((a) => [a.hreflang, a.getAttribute('href')])).toEqual([
      ['en', '/en/faq'],
      ['fr', '/fr/faq'],
    ]);
    expect(row(container, 'fr')).toHaveTextContent('Lire cette page en français');
  });

  it('offers nothing on a page with one address', () => {
    const { container } = render(LanguageSuggestion, { path: '/login' });
    expect(container.querySelector('aside')).toBeNull();
  });

  it('remembers the language of a followed link', async () => {
    const { container } = render(LanguageSuggestion, { path: '/faq' });
    await fireEvent.click(row(container, 'fr').querySelector('a')!);
    expect(localStorage.getItem('bmx-locale')).toBe('fr');
    expect(document.documentElement.dataset.suggestLang).toBeUndefined();
  });

  it('leaves this page alone when the link opens in a new tab', async () => {
    const { container } = render(LanguageSuggestion, { path: '/faq' });
    await fireEvent.click(row(container, 'fr').querySelector('a')!, { ctrlKey: true });
    expect(get(locale)).toBe('nl');
    expect(localStorage.getItem('bmx-locale')).toBeNull();
  });

  it('keeps the current language when dismissed, and does not ask again', async () => {
    const { container } = render(LanguageSuggestion, { path: '/faq' });
    await fireEvent.click(row(container, 'fr').querySelector('button')!);
    expect(localStorage.getItem('bmx-locale')).toBe('nl');
    expect(document.documentElement.dataset.suggestLang).toBeUndefined();
  });
});
