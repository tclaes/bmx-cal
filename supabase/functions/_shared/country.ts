/**
 * Countries in every supported language, from the runtime's own country names (`Intl.DisplayNames`).
 * A location's country is stored as free text: an ISO 3166 code (`BE`) or a name (`Latvia`, `België`).
 */

/** The languages a country is searchable in, whatever the selected language. */
export const COUNTRY_NAME_LOCALES = ['en', 'nl', 'fr'] as const;

/** Codes the browser names that are no country (unknown region, EU, UN, …). */
const NOT_COUNTRIES = new Set(['ZZ', 'EU', 'EZ', 'UN', 'QO', 'XA', 'XB']);

let lookup: Map<string, string> | null = null;
let namesByCode: Map<string, string[]> | null = null;

function regionNames(locale: string): Intl.DisplayNames | null {
  try {
    return new Intl.DisplayNames([locale], { type: 'region', fallback: 'none' });
  } catch {
    // ignored: a browser without this locale offers no names in it
    return null;
  }
}

function build(): void {
  lookup = new Map();
  namesByCode = new Map();
  const displays = COUNTRY_NAME_LOCALES.map(regionNames).filter((d): d is Intl.DisplayNames => d !== null);
  const A = 'A'.charCodeAt(0);
  for (let i = 0; i < 26; i++) {
    for (let j = 0; j < 26; j++) {
      const code = String.fromCharCode(A + i, A + j);
      if (NOT_COUNTRIES.has(code)) continue;
      const names: string[] = [];
      for (const display of displays) {
        let name: string | undefined;
        try {
          name = display.of(code);
        } catch {
          // ignored: a code the browser rejects is no country
          name = undefined;
        }
        // Without a name the browser does not know the code (fallback: 'none').
        if (name && name !== code) names.push(name);
      }
      if (names.length === 0) continue;
      namesByCode.set(code, names);
      lookup.set(code.toLowerCase(), code);
      for (const name of names) {
        const key = name.toLowerCase();
        if (!lookup.has(key)) lookup.set(key, code);
      }
    }
  }
}

/** The ISO 3166 code of a stored country (a code or a name in en, nl or fr), or null when it is no known country. */
export function resolveCountryCode(raw: string | null | undefined): string | null {
  const key = raw?.trim().toLowerCase();
  if (!key) return null;
  if (!lookup) build();
  return lookup!.get(key) ?? null;
}

/** The names of a country in en, nl and fr (without duplicates), or [] for an unknown code. */
export function countryNames(code: string): string[] {
  if (!namesByCode) build();
  return [...new Set(namesByCode!.get(code.toUpperCase()) ?? [])];
}
