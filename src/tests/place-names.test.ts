import { describe, it, expect, vi } from 'vitest';
import { get, writable } from 'svelte/store';
import {
  createPlaceNames,
  extractCity,
  sourceLanguages,
  PLACE_NAMES_STORAGE_KEY,
  type TranslatorApi,
} from '../shared/utils/place-names';
import type { Locale } from '../i18n';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) };
}

/** A fake Translator: `answers` maps "source>target:text" to the result. */
function fakeApi(
  answers: Record<string, string>,
  availability: 'available' | 'downloadable' | 'unavailable' = 'available'
) {
  const state = { availability };
  const create = vi.fn(async ({ sourceLanguage, targetLanguage }: { sourceLanguage: string; targetLanguage: string }) => ({
    translate: vi.fn(async (text: string) => {
      const answer = answers[`${sourceLanguage}>${targetLanguage}:${text}`];
      if (answer === undefined) throw new Error('no answer');
      return answer;
    }),
  }));
  const api: TranslatorApi = {
    availability: vi.fn(async () => state.availability),
    create,
  };
  return { api, create, state };
}

function setup(api: TranslatorApi | null, lang: Locale = 'fr', storage = memoryStorage()) {
  const locale = writable<Locale>(lang);
  const names = createPlaceNames({ api, storage, locale });
  const show = (city: string, country: string | null) => get(names.cityName)(city, country);
  return { ...names, locale, storage, show };
}

describe('extractCity', () => {
  it('takes the city out of the frame', () => {
    expect(extractCity('la ville de Bruxelles', 'fr', 'Brussel')).toBe('Bruxelles');
    expect(extractCity('La ville d’Anvers.', 'fr', 'Antwerpen')).toBe('Anvers');
    expect(extractCity('de stad Luik', 'nl', 'Liège')).toBe('Luik');
    expect(extractCity('The city of Brussels', 'en', 'Brussel')).toBe('Brussels');
  });

  it('rejects results without the frame, too long, or turned into a word', () => {
    expect(extractCity('Bruxelles', 'fr', 'Brussel')).toBeNull();
    expect(extractCity('le grenier', 'fr', 'Zolder')).toBeNull();
    expect(extractCity('la ville de grenier', 'fr', 'Zolder')).toBeNull();
    expect(extractCity('la ville de ', 'fr', 'Zolder')).toBeNull();
    expect(extractCity(`la ville de ${'x'.repeat(40)}`, 'fr', 'Peer')).toBeNull();
  });
});

describe('sourceLanguages', () => {
  it('follows the country and skips the target language', () => {
    expect(sourceLanguages('BE', 'en')).toEqual(['nl', 'fr']);
    expect(sourceLanguages('Belgique', 'fr')).toEqual(['nl']);
    expect(sourceLanguages('Netherlands', 'nl')).toEqual([]);
    expect(sourceLanguages('Latvia', 'fr')).toEqual([]);
    expect(sourceLanguages(null, 'fr')).toEqual([]);
  });
});

describe('createPlaceNames', () => {
  it('shows the stored name without the Translator API', () => {
    const { show } = setup(null);
    expect(show('Brussel', 'BE')).toBe('Brussel');
  });

  it('translates in the background and caches the result', async () => {
    const { api, create } = fakeApi({ 'nl>fr:de stad Brussel': 'la ville de Bruxelles' });
    const { show, storage } = setup(api);
    expect(show('Brussel', 'BE')).toBe('Brussel');
    await flush();
    expect(show('Brussel', 'BE')).toBe('Bruxelles');
    expect(JSON.parse(storage.data[PLACE_NAMES_STORAGE_KEY])).toEqual({ 'nl>fr:Brussel': 'Bruxelles' });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('uses the device cache without translating again', () => {
    const { api, create } = fakeApi({});
    const storage = memoryStorage({ [PLACE_NAMES_STORAGE_KEY]: JSON.stringify({ 'nl>fr:Brussel': 'Bruxelles' }) });
    const { show } = setup(api, 'fr', storage);
    expect(show('Brussel', 'BE')).toBe('Bruxelles');
    expect(create).not.toHaveBeenCalled();
  });

  it('keeps the stored name when the result loses the frame', async () => {
    const { api } = fakeApi({ 'nl>fr:de stad Zolder': 'le grenier' });
    const { show } = setup(api);
    show('Zolder', 'BE');
    await flush();
    expect(show('Zolder', 'BE')).toBe('Zolder');
  });

  it('keeps the stored name when translating fails', async () => {
    const { api } = fakeApi({});
    const { show } = setup(api);
    show('Peer', 'BE');
    await flush();
    expect(show('Peer', 'BE')).toBe('Peer');
  });

  it('tries French after Dutch for a Belgian city', async () => {
    const { api } = fakeApi({
      'nl>en:de stad Liège': 'the city of Liège',
      'fr>en:la ville de Liège': 'the city of Liege',
    });
    const { show } = setup(api, 'en');
    show('Liège', 'BE');
    await flush();
    show('Liège', 'BE');
    await flush();
    expect(show('Liège', 'BE')).toBe('Liege');
  });

  it('does not translate a city into its own language or from an unknown country', async () => {
    const { api, create } = fakeApi({});
    const { show } = setup(api, 'nl');
    expect(show('Arnhem', 'NL')).toBe('Arnhem');
    expect(show('Riga', 'Latvia')).toBe('Riga');
    await flush();
    expect(create).not.toHaveBeenCalled();
  });

  it('downloads a model only after a language choice', async () => {
    const { api, create, state } = fakeApi({ 'nl>fr:de stad Brussel': 'la ville de Bruxelles' }, 'downloadable');
    const { show, prepare } = setup(api);
    show('Brussel', 'BE');
    await flush();
    expect(create).not.toHaveBeenCalled();
    expect(show('Brussel', 'BE')).toBe('Brussel');

    prepare('fr');
    await flush();
    expect(create).toHaveBeenCalledTimes(1);
    state.availability = 'available';
    show('Brussel', 'BE');
    await flush();
    expect(show('Brussel', 'BE')).toBe('Bruxelles');
  });

  it('follows the selected language', async () => {
    const { api } = fakeApi({
      'nl>fr:de stad Brussel': 'la ville de Bruxelles',
      'nl>en:de stad Brussel': 'the city of Brussels',
    });
    const { show, locale } = setup(api);
    show('Brussel', 'BE');
    await flush();
    locale.set('en');
    show('Brussel', 'BE');
    await flush();
    expect(show('Brussel', 'BE')).toBe('Brussels');
    locale.set('nl');
    expect(show('Brussel', 'BE')).toBe('Brussel');
  });
});
