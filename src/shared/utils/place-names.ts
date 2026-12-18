/**
 * City names in the selected language, translated on the device by the browser's built-in
 * Translator API (Chrome 138+ desktop, Edge). Without the API, and whenever a translation is
 * missing, fails or looks wrong, the stored name is shown. See
 * openspec/specs/calendar-overview "City names follow the selected language".
 */
import { derived, writable, type Readable } from 'svelte/store';
import { locale, type Locale } from '../../i18n';
import { resolveCountryCode } from './country';
import type { CityName } from './race-view';

type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available';

interface TranslatorLike {
  translate(text: string): Promise<string>;
}

/** The part of the Translator API this module uses. */
export interface TranslatorApi {
  availability(options: { sourceLanguage: string; targetLanguage: string }): Promise<Availability>;
  create(options: { sourceLanguage: string; targetLanguage: string }): Promise<TranslatorLike>;
}

/**
 * A place name is never sent alone (Dutch "Zolder" is also the word for "attic"): it goes inside a
 * short sentence, and the result only counts when that sentence comes back around it.
 */
const FRAMES: Record<string, { make: (city: string) => string; prefixes: string[] }> = {
  nl: { make: city => `de stad ${city}`, prefixes: ['de stad '] },
  fr: { make: city => `la ville de ${city}`, prefixes: ['la ville de ', 'la ville d’', "la ville d'"] },
  en: { make: city => `the city of ${city}`, prefixes: ['the city of '] },
  de: { make: city => `die Stadt ${city}`, prefixes: ['die stadt '] },
};

/** The languages a city of a country is written in, tried in this order. Other countries are not translated. */
const SOURCES_BY_COUNTRY: Record<string, string[]> = {
  BE: ['nl', 'fr'],
  NL: ['nl'],
  FR: ['fr'],
  LU: ['fr'],
  MC: ['fr'],
  DE: ['de'],
  AT: ['de'],
  GB: ['en'],
  IE: ['en'],
};

export const PLACE_NAMES_STORAGE_KEY = 'bmx-place-names-v1';

/** The city in a translator's result, or null when the result does not look like the frame around one name. */
export function extractCity(result: string, target: string, stored: string): string | null {
  const frame = FRAMES[target];
  if (!frame) return null;
  const text = result.trim().replace(/\.$/, '').trim();
  const lower = text.toLowerCase();
  for (const prefix of frame.prefixes) {
    if (!lower.startsWith(prefix)) continue;
    const city = text.slice(prefix.length).trim();
    if (!city || city.length > stored.length * 2 + 10) return null;
    // A name that became a lower-case word ("grenier") is a translated word, not a place.
    const first = city.charAt(0);
    if (first !== first.toUpperCase() && stored.charAt(0) === stored.charAt(0).toUpperCase()) return null;
    return city;
  }
  return null;
}

/** The languages to translate a city of this stored country from into `target`. */
export function sourceLanguages(country: string | null | undefined, target: string): string[] {
  const code = resolveCountryCode(country);
  return (code ? (SOURCES_BY_COUNTRY[code] ?? []) : []).filter(source => source !== target);
}

function pairKey(source: string, target: string): string {
  return `${source}>${target}`;
}

function entryKey(source: string, target: string, city: string): string {
  return `${pairKey(source, target)}:${city}`;
}

interface Storage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface PlaceNamesOptions {
  /** The Translator API, or null when the browser has none. */
  api: TranslatorApi | null;
  storage: Storage | null;
  locale: Readable<Locale>;
}

export function createPlaceNames({ api, storage, locale: localeStore }: PlaceNamesOptions) {
  /** `source>target:city` → the translated city, or '' to keep the stored name. */
  let entries: Record<string, string> = {};
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(PLACE_NAMES_STORAGE_KEY) ?? '{}');
    if (parsed && typeof parsed === 'object') entries = parsed as Record<string, string>;
  } catch {
    // ignored: a damaged cache starts empty
    entries = {};
  }

  /** Bumped whenever a lookup could give another answer, so the views render again. */
  const revision = writable(0);
  const bump = () => revision.update(n => n + 1);

  /** Pairs this page can translate with right now, or null while it is not known yet. */
  const translators = new Map<string, Promise<TranslatorLike | null>>();
  /** Pairs without a usable model in this page (until the user picks a language). */
  const blocked = new Set<string>();
  /** Source languages of the cities asked for, so a language choice knows which models to fetch. */
  const sourcesSeen = new Set<string>();

  const queue: Array<{ source: string; target: string; city: string }> = [];
  const queued = new Set<string>();
  let running = false;

  function getTranslator(source: string, target: string, allowDownload: boolean): Promise<TranslatorLike | null> {
    const key = pairKey(source, target);
    const known = translators.get(key);
    if (known) return known;
    const created = (async () => {
      if (!api) return null;
      try {
        const availability = await api.availability({ sourceLanguage: source, targetLanguage: target });
        if (availability === 'unavailable') return null;
        // Creating a pair that still has to download needs user activation (a language choice).
        if (availability !== 'available' && !allowDownload) return null;
        return await api.create({ sourceLanguage: source, targetLanguage: target });
      } catch {
        // ignored: no model for this pair (policy, storage, language); the stored name is shown
        return null;
      }
    })();
    translators.set(key, created);
    created.then(translator => {
      if (translator) return;
      translators.delete(key);
      blocked.add(key);
      bump();
    });
    return created;
  }

  function save(): void {
    try {
      storage?.setItem(PLACE_NAMES_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // ignored: storage full or blocked; the translations still apply in this page
    }
  }

  async function run(): Promise<void> {
    if (running) return;
    running = true;
    try {
      while (queue.length > 0) {
        const job = queue.shift()!;
        const key = entryKey(job.source, job.target, job.city);
        queued.delete(key);
        if (key in entries || blocked.has(pairKey(job.source, job.target))) continue;
        const translator = await getTranslator(job.source, job.target, false);
        if (!translator) continue;
        try {
          const result = await translator.translate(FRAMES[job.source].make(job.city));
          entries[key] = extractCity(result, job.target, job.city) ?? '';
        } catch {
          // ignored: a failed translation keeps the stored name
          entries[key] = '';
        }
        save();
        bump();
      }
    } finally {
      running = false;
    }
  }

  function request(source: string, target: string, city: string): void {
    const key = entryKey(source, target, city);
    if (queued.has(key)) return;
    queued.add(key);
    queue.push({ source, target, city });
    void run();
  }

  function lookup(target: Locale, city: string, country: string | null | undefined): string {
    if (!api || !city.trim()) return city;
    for (const source of sourceLanguages(country, target)) {
      if (!FRAMES[source] || !FRAMES[target]) continue;
      sourcesSeen.add(source);
      if (blocked.has(pairKey(source, target))) continue;
      const entry = entries[entryKey(source, target, city)];
      if (entry === undefined) {
        request(source, target, city);
        return city;
      }
      if (entry && entry !== city) return entry;
    }
    return city;
  }

  const cityName: Readable<CityName> = derived([localeStore, revision], ([$locale]) => {
    return (city: string, country: string | null | undefined) => lookup($locale, city, country);
  });

  /**
   * Call from the language switch's change handler: it has user activation, so models that still
   * have to be downloaded may be created now, for the languages of the cities seen so far.
   */
  function prepare(target: Locale): void {
    if (!api) return;
    for (const source of sourcesSeen) {
      if (source === target) continue;
      const key = pairKey(source, target);
      if (!blocked.has(key)) continue;
      blocked.delete(key);
      void getTranslator(source, target, true).then(translator => {
        if (translator) bump();
      });
    }
    bump();
  }

  return { cityName, prepare };
}

function browserTranslator(): TranslatorApi | null {
  return typeof globalThis !== 'undefined' && 'Translator' in globalThis
    ? ((globalThis as unknown as { Translator: TranslatorApi }).Translator ?? null)
    : null;
}

function browserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // ignored: storage blocked; translations are not kept between visits
    return null;
  }
}

const placeNames = createPlaceNames({ api: browserTranslator(), storage: browserStorage(), locale });

/** `$cityName(city, country)`: the city in the selected language where the browser can translate it. */
export const cityName = placeNames.cityName;

/** Lets the language switch fetch translation models after the user picks a language. */
export const preparePlaceNames = placeNames.prepare;
