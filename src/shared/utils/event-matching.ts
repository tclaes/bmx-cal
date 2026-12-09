import type { ParsedEvent, ExistingEventLite, EventMatch } from '@types';

/** Doubt window: a parsed event this many days (or fewer) from an existing one may be the same event. */
export const DOUBT_DAY_WINDOW = 3;
/** Share of title words two titles must have in common to count as similar. */
export const TITLE_OVERLAP_THRESHOLD = 0.6;
export const MAX_CANDIDATES = 3;
const MIN_SUBSTRING_LOCATION_LENGTH = 4;

// Words that say nothing about which event it is (and years, see normalizeTitle).
const NOISE_WORDS = new Set(['bmx', 'race', 'races', 'wedstrijd', 'wedstrijden', 'course', 'courses']);

const YEAR = /^20\d{2}$/;

const baseNormalize = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export function normalizeTitle(title: string): string {
  const base = baseNormalize(title);
  const kept = base.split(' ').filter(w => w && !NOISE_WORDS.has(w) && !YEAR.test(w));
  if (kept.length > 0) return kept.join(' ');
  // A title made only of noise words ("BMX Race") keeps its plain form instead of vanishing;
  // the season year still goes, so "BMX Race 2026" and "BMX Race 2027" are the same title.
  const withoutYears = base.split(' ').filter(w => w && !YEAR.test(w)).join(' ');
  return withoutYears || base;
}

export type TitleSimilarity = 'same' | 'similar' | 'none';

export function compareTitles(a: string, b: string): TitleSimilarity {
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  if (!na || !nb) return 'none';
  if (na === nb) return 'same';
  const [short, long] = na.length <= nb.length ? [na, nb] : [nb, na];
  if (short.length >= 4 && long.includes(short)) return 'similar';
  const wa = new Set(na.split(' '));
  const wb = new Set(nb.split(' '));
  const common = [...wa].filter(w => wb.has(w)).length;
  const overlap = common / Math.min(wa.size, wb.size);
  return overlap >= TITLE_OVERLAP_THRESHOLD ? 'similar' : 'none';
}

export function isSameLocation(parsed: ParsedEvent, existing: ExistingEventLite): boolean {
  if (parsed.location_id && existing.location_id && parsed.location_id === existing.location_id) return true;
  const a = baseNormalize(parsed.location ?? '');
  const b = baseNormalize(existing.location ?? '');
  if (!a || !b || b === 'tbd' || a === 'tbd') return false;
  // Very short names would match inside any longer name, so only whole-name equality counts for them.
  return a === b || (Math.min(a.length, b.length) >= MIN_SUBSTRING_LOCATION_LENGTH && (a.includes(b) || b.includes(a)));
}

const DAY_MS = 24 * 60 * 60 * 1000;

function dayDistance(a: string, b: string): number {
  return Math.abs(Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / DAY_MS));
}

interface Scored {
  event: ExistingEventLite;
  status: 'duplicate' | 'doubt';
  distance: number;
}

function score(
  parsed: ParsedEvent,
  existing: ExistingEventLite,
  titleIsUnique: boolean,
): Scored | null {
  const distance = dayDistance(parsed.date, existing.date);
  if (Number.isNaN(distance)) return null;
  const title = compareTitles(parsed.title ?? '', existing.title);
  const sameLocation = isSameLocation(parsed, existing);

  if (distance === 0 && (title === 'same' || (sameLocation && title === 'similar'))) {
    return { event: existing, status: 'duplicate', distance };
  }
  if (distance <= DOUBT_DAY_WINDOW && (title !== 'none' || sameLocation)) {
    return { event: existing, status: 'doubt', distance };
  }
  // The same title on another date is only a hint when the title is not a recurring one
  // (weekly trainings share a title on purpose) and the event is in the same year (same season).
  if (title === 'same' && titleIsUnique && parsed.date.slice(0, 4) === existing.date.slice(0, 4)) {
    return { event: existing, status: 'doubt', distance };
  }
  return null;
}

/**
 * Compares parsed events with the existing events (already limited to the import's team by the
 * caller). Returns one match per parsed event, in the same order.
 *
 * An existing event that is a certain duplicate of one parsed event is not offered as a doubtful
 * candidate for another, so a file with weekly trainings does not flag every week.
 */
export function classifyParsedEvents(parsed: ParsedEvent[], existing: ExistingEventLite[]): EventMatch[] {
  const parsedTitleCount = new Map<string, number>();
  for (const p of parsed) {
    const key = normalizeTitle(p.title ?? '');
    parsedTitleCount.set(key, (parsedTitleCount.get(key) ?? 0) + 1);
  }

  const scored = parsed.map(p => {
    const unique = (parsedTitleCount.get(normalizeTitle(p.title ?? '')) ?? 0) === 1;
    return existing
      .map(e => score(p, e, unique))
      .filter((s): s is Scored => s !== null)
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'duplicate' ? -1 : 1;
        return a.distance - b.distance;
      });
  });

  const claimed = new Set<string>();
  for (const list of scored) {
    if (list[0]?.status === 'duplicate') claimed.add(list[0].event.id);
  }

  return scored.map(list => {
    if (list[0]?.status === 'duplicate') {
      return { status: 'duplicate', candidates: [list[0].event] };
    }
    const doubtful = list.filter(s => !claimed.has(s.event.id)).slice(0, MAX_CANDIDATES);
    return doubtful.length > 0
      ? { status: 'doubt', candidates: doubtful.map(s => s.event) }
      : { status: 'new', candidates: [] };
  });
}
