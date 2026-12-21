import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { get } from 'svelte/store';
import LanguageSwitcher from '../layout/LanguageSwitcher.svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { locale } from '../i18n';

describe('LanguageSwitcher', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(goto).mockClear();
    page.url = new URL('http://localhost/login');
    locale.setLocale('en');
  });

  it.each([
    ['en', 'Language'],
    ['nl', 'Taal'],
    ['fr', 'Langue'],
  ] as const)('is named in the current language (%s)', (code, name) => {
    locale.setLocale(code);
    const { getByRole } = render(LanguageSwitcher);
    expect(getByRole('combobox', { name })).toBeInTheDocument();
  });

  it('offers every supported locale, with the current one selected', () => {
    locale.setLocale('nl');
    const { getByRole } = render(LanguageSwitcher);
    const select = getByRole('combobox', { name: 'Taal' }) as HTMLSelectElement;

    expect(Array.from(select.options).map((o) => o.value)).toEqual(['en', 'nl', 'fr']);
    expect(select.value).toBe('nl');
  });

  it('switches and persists the locale on change', async () => {
    const { getByRole } = render(LanguageSwitcher);
    document.documentElement.dataset.suggestLang = 'fr';
    const select = getByRole('combobox', { name: 'Language' }) as HTMLSelectElement;

    select.value = 'fr';
    await fireEvent.change(select);

    expect(get(locale)).toBe('fr');
    expect(localStorage.getItem('bmx-locale')).toBe('fr');
    expect(document.documentElement.dataset.suggestLang).toBeUndefined();
    expect(select.value).toBe('fr');
  });

  it('stays on the page when it has one address', async () => {
    const { getByRole } = render(LanguageSwitcher);
    await fireEvent.change(getByRole('combobox'), { target: { value: 'fr' } });
    expect(goto).not.toHaveBeenCalled();
  });

  it.each([
    ['http://localhost/en/faq?a=1#q', 'fr', '/fr/faq?a=1#q'],
    ['http://localhost/en', 'nl', '/'],
    // Back to the current address, while the page of an earlier choice is still loading.
    ['http://localhost/faq', 'nl', '/faq'],
  ])('goes from %s in %s to %s', async (from, language, to) => {
    page.url = new URL(from);
    const { getByRole } = render(LanguageSwitcher);
    await fireEvent.change(getByRole('combobox'), { target: { value: language } });
    expect(goto).toHaveBeenCalledWith(to, expect.objectContaining({ replace: true }));
  });

  it('shows language codes, with the full name as a tooltip', () => {
    const { getByRole } = render(LanguageSwitcher);
    const options = Array.from((getByRole('combobox') as HTMLSelectElement).options);

    expect(options.map((o) => o.textContent?.trim())).toEqual(['EN', 'NL', 'FR']);
    expect(options.map((o) => o.title)).toEqual(['English', 'Nederlands', 'Français']);
  });
});
