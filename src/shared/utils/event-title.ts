/**
 * Display-title normalization for imported events (see GitHub issue 160).
 *
 * Rules, as confirmed by the owner:
 * 1. Format: series, round (if any), place, country code. No ALL CAPS.
 * 2. Belgian series keep their short name: TC, FC, CW, KVC, BK.
 * 3. International series are written out: European Cup, European Championship,
 *    UCI World Cup, UCI World Championship, 3 Nations Cup.
 * 4. Only European Cup and UCI World Cup keep a round, written `Round 3` or `Round 3/4`.
 * 5. The place is taken from the event's location when the title has none.
 * 6. International series get a 2-letter country code, never in brackets (`Verona IT`).
 *    A location without a country is in Belgium (`Zolder BE`); with no location at all, no code.
 * 7. A province stays in brackets: `FC Peer (PK Limburg)`.
 * 8. Dates in the title are dropped.
 * 9. Regional races read `Regionale wedstrijd <place>`, indoor ones `Regionale wedstrijd Indoor <place>`.
 * 10. A title from no known series keeps its own wording, with the place added.
 * 11. Placeholders (`Reservedatum ...`) are not events: they normalize to null.
 *
 * This is the stored display title. `normalizeTitle` in event-matching.ts is a separate matching key.
 */

type Series = {
  pattern: RegExp;
  name: string;
  international: boolean;
  keepsRound: boolean;
};

// Order matters: championships before cups, so "World Championship" is not read as "World Cup".
const SERIES: Series[] = [
  { pattern: /^(?:EK\/CE|EK|(?:UEC\s+)?European\s+Championships?)\b/i, name: 'European Championship', international: true, keepsRound: false },
  { pattern: /^(?:WK\/CM|WK|(?:UCI\s+)?World\s+Championships?)\b/i, name: 'UCI World Championship', international: true, keepsRound: false },
  { pattern: /^(?:UCI\s+)?World\s+Cup(?:\s+BMX)?\b/i, name: 'UCI World Cup', international: true, keepsRound: true },
  { pattern: /^(?:EC|(?:UEC\s+)?(?:BMX\s+)?European\s+Cup)\b/i, name: 'European Cup', international: true, keepsRound: true },
  { pattern: /^3[\s-]*nations?(?:\s*cup)?\b/i, name: '3 Nations Cup', international: true, keepsRound: false },
  { pattern: /^(?:(?:Toyo\s+Tires\s+)?Topcompetitie(?:\s+BMX)?(?:\s+TC)?|TC)\b/i, name: 'TC', international: false, keepsRound: false },
  { pattern: /^(?:Flanders\s+(?:BMX\s+)?(?:series|cup)|FC)\b/i, name: 'FC', international: false, keepsRound: false },
  { pattern: /^(?:Coupe\s+de\s+Wallonie|CW)\b/i, name: 'CW', international: false, keepsRound: false },
  { pattern: /^(?:Kampioenschap\s+voor\s+clubs|KVC)\b/i, name: 'KVC', international: false, keepsRound: false },
  { pattern: /^(?:BK\/CB|BK|Belgische?\s+Kampioenschap(?:pen)?)\b/i, name: 'BK', international: false, keepsRound: false },
];

const PLACEHOLDER = /^reserve\s*datum\b/i;
const REGIONAL = /^(?:regionale\s+wedstrijd|indoor\s+wedstrijd)\b/i;
const INDOOR = /\bindoor\b/i;

// IOC codes (used by UCI/UEC calendars) and country names to ISO 3166 alpha-2.
const COUNTRY_CODES: Record<string, string> = {
  AUS: 'AU', AUT: 'AT', BEL: 'BE', CHN: 'CN', CZE: 'CZ', DEN: 'DK', ESP: 'ES', FRA: 'FR',
  GBR: 'GB', GER: 'DE', ITA: 'IT', LAT: 'LV', NED: 'NL', NOR: 'NO', POL: 'PL', POR: 'PT',
  SUI: 'CH', SWE: 'SE', TUR: 'TR', USA: 'US',
};
const COUNTRY_NAMES: Record<string, string> = {
  belgie: 'BE', belgium: 'BE', belgique: 'BE', china: 'CN', france: 'FR', frankrijk: 'FR',
  germany: 'DE', duitsland: 'DE', italy: 'IT', italie: 'IT', netherlands: 'NL', nederland: 'NL',
  turkey: 'TR', turkije: 'TR', usa: 'US',
};
const ISO_CODES = new Set(Object.values(COUNTRY_CODES));
const HOME_COUNTRY = 'BE';

/** The alpha-2 code for a trailing "ITA" or "IT" token, so normalized titles normalize to themselves. */
const trailingCode = (token: string | undefined): string | null =>
  !token ? null : (COUNTRY_CODES[token] ?? (ISO_CODES.has(token) ? token : null));

const ROUND = /^(?:rounds?\s*)?#?\s*(\d{1,2})(?:\s*(?:\/|-|&)\s*(\d{1,2}))?\b\s*/i;
const PROVINCE = /\s*\((PK\s+[^)]+)\)/i;
const BRACKET_COUNTRY = /\s*\(([A-Z]{2,3})\)/;
const TRAILING_DATES = /\s+\d{1,2}(?:\s*-\s*\d{1,2})?$/;
// Only a range counts as a date in free text: a lone trailing number may be part of the name.
const TRAILING_DATE_RANGE = /\s+\d{1,2}\s*-\s*\d{1,2}$/;

const plainKey = (text: string): string =>
  text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

const collapse = (text: string): string => text.replace(/\s+/g, ' ').trim();

/** "PEER" → "Peer"; words that are not all caps, and short codes like "PK", stay as they are. */
const fixCaps = (text: string): string =>
  text.replace(/\p{L}[\p{L}'.]*/gu, word =>
    word.length > 2 && word === word.toUpperCase() ? word[0] + word.slice(1).toLowerCase() : word,
  );

/** "Habay - La - Neuve" → "Habay-La-Neuve". */
const tidyPlace = (place: string): string => fixCaps(collapse(place.replace(/\s*-\s*/g, '-')));

function countryOf(text: string): string | null {
  const bracket = text.match(BRACKET_COUNTRY);
  if (bracket) return trailingCode(bracket[1]);
  const trailing = trailingCode(text.match(/\s([A-Z]{2,3})$/)?.[1]);
  if (trailing) return trailing;
  return COUNTRY_NAMES[plainKey(text)] ?? null;
}

type Place = { place: string; country: string | null };

/** Splits a free-text place ("Verona (ITA)", "Brisbane, Queensland (AUS)", "China") into place and country. */
function parsePlace(text: string | null | undefined): Place {
  const raw = collapse(text ?? '');
  if (!raw || plainKey(raw) === 'tbd') return { place: '', country: null };
  const country = countryOf(raw);
  if (COUNTRY_NAMES[plainKey(raw)]) return { place: '', country };
  const bareCode = trailingCode(raw.match(/^[A-Z]{2,3}$/)?.[0]);
  if (bareCode) return { place: '', country: bareCode };
  let place = raw.replace(BRACKET_COUNTRY, (match, code: string) => (trailingCode(code) ? '' : match));
  const trailing = place.match(/\s([A-Z]{2,3})$/);
  if (trailing && trailingCode(trailing[1])) place = place.slice(0, -trailing[0].length);
  place = place.split(',')[0].replace(TRAILING_DATE_RANGE, '');
  return { place: tidyPlace(place), country };
}

const join = (...parts: (string | null | undefined)[]): string => parts.filter(Boolean).join(' ');

function normalizeSeries(series: Series, rest: string, location: Place): string {
  let remainder = collapse(rest.replace(/^BMX\b/i, ''));

  let round = '';
  const roundMatch = remainder.match(ROUND);
  if (roundMatch) {
    round = roundMatch[2] ? `Round ${roundMatch[1]}/${roundMatch[2]}` : `Round ${roundMatch[1]}`;
    remainder = remainder.slice(roundMatch[0].length);
  }

  const province = remainder.match(PROVINCE)?.[1] ?? '';
  remainder = collapse(remainder.replace(PROVINCE, '').replace(TRAILING_DATES, ''));

  const fromTitle = parsePlace(remainder);
  const place = fromTitle.place || location.place;
  const country = series.international ? (fromTitle.country ?? location.country ?? (location.place ? HOME_COUNTRY : null)) : null;

  return join(
    series.name,
    series.keepsRound ? round : '',
    place,
    country,
    province ? `(${fixCaps(province.replace(/^pk\b/i, 'PK'))})` : '',
  );
}

function normalizeRegional(raw: string, location: Place): string {
  const indoor = INDOOR.test(raw);
  const rest = collapse(raw.replace(REGIONAL, '').replace(INDOOR, ''));
  const place = parsePlace(rest).place || location.place;
  return join('Regionale wedstrijd', indoor ? 'Indoor' : '', place);
}

function normalizeOther(raw: string, location: Place): string {
  const title = fixCaps(collapse(raw.replace(TRAILING_DATE_RANGE, '')));
  if (!location.place || plainKey(title).includes(plainKey(location.place))) return title;
  return join(title, location.place);
}

/**
 * Normalizes an event title to the house style.
 * `location` is the event's location field; it supplies the place and country when the title lacks them.
 * Returns null for placeholders that are not real events.
 */
export function normalizeEventTitle(raw: string, location?: string | null): string | null {
  const title = collapse(raw);
  if (!title || PLACEHOLDER.test(title)) return null;
  const place = parsePlace(location);

  if (REGIONAL.test(title)) return normalizeRegional(title, place);

  for (const series of SERIES) {
    const match = title.match(series.pattern);
    if (match) return normalizeSeries(series, title.slice(match[0].length), place);
  }
  return normalizeOther(title, place);
}

/** The words of a normalized title that are shown in the visitor's language (see `eventTitles` in the locales). */
export type EventTitleLabels = {
  europeanCup: string;
  europeanChampionship: string;
  worldCup: string;
  worldChampionship: string;
  threeNationsCup: string;
  round: string;
  regionalRace: string;
  regionalRaceIndoor: string;
};

const LOCALIZED_SERIES: { name: string; key: keyof EventTitleLabels }[] = [
  { name: 'European Championship', key: 'europeanChampionship' },
  { name: 'UCI World Championship', key: 'worldChampionship' },
  { name: 'UCI World Cup', key: 'worldCup' },
  { name: 'European Cup', key: 'europeanCup' },
  { name: '3 Nations Cup', key: 'threeNationsCup' },
];
const NORMALIZED_ROUND = /^Round (\d{1,2}(?:\/\d{1,2})?)(?=\s|$)/;
const NORMALIZED_REGIONAL = /^Regionale wedstrijd(?: (Indoor))?(?=\s|$)/;

/**
 * Shows a stored title in the visitor's language. The stored title stays in the house style of
 * normalizeEventTitle (English series names, "Round", "Regionale wedstrijd"); only those words are
 * translated here. Places, country codes, Belgian short names (TC, FC, CW, KVC, BK) and titles
 * from no known series are shown as stored.
 */
export function localizeEventTitle(title: string, labels: EventTitleLabels): string {
  const regional = title.match(NORMALIZED_REGIONAL);
  if (regional) {
    return labels[regional[1] ? 'regionalRaceIndoor' : 'regionalRace'] + title.slice(regional[0].length);
  }

  const series = LOCALIZED_SERIES.find(({ name }) => title === name || title.startsWith(`${name} `));
  if (!series) return title;
  let rest = title.slice(series.name.length).trimStart();
  const round = rest.match(NORMALIZED_ROUND);
  if (round) rest = `${labels.round} ${round[1]}${rest.slice(round[0].length)}`;
  return join(labels[series.key], rest);
}
