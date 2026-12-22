// Which races are in a post, and how several rows become one entry. Pure, so it is unit-tested under Node.
import { resolveCountryCode } from "../_shared/country.ts";
import type { TypeStyleSource } from "../_shared/race-type.ts";

/** A public race as the database returns it. */
export interface RaceRow {
  title: string;
  date: string;
  end_date: string | null;
  status: string | null;
  /** Free text, the only place name of a race without a linked location. */
  location: string | null;
  location_id: string | null;
  event_types: TypeStyleSource | null;
  locations: { name: string; city: string | null; country: string | null } | null;
}

/** The seven days a post covers, as ISO dates. */
export interface Period {
  /** The Friday, which also identifies the post. */
  start: string;
  /** The Thursday after it. */
  end: string;
}

/** One race on the card and in the caption. */
export interface Entry {
  title: string;
  /** First and last race day within the period. */
  from: string;
  to: string;
  place: string;
  /** Null in Belgium and for an unknown country. */
  country: { nl: string; fr: string } | null;
  type: TypeStyleSource | null;
}

const FRIDAY = 5;

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** The period that starts on this Friday, or null when the text is no Friday. */
export function periodFrom(friday: string): Period | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(friday)) return null;
  const date = new Date(`${friday}T00:00:00Z`);
  // The round trip refuses dates that do not exist, such as 30 February.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== friday) return null;
  if (date.getUTCDay() !== FRIDAY) return null;
  return { start: friday, end: addDays(friday, 6) };
}

/** The period of the first Friday after today: the same one for Wednesday's preview and Thursday's post. */
export function nextPeriod(now: Date): Period {
  const today = now.toISOString().slice(0, 10);
  const daysUntilFriday = (FRIDAY - now.getUTCDay() + 7) % 7 || 7;
  const start = addDays(today, daysUntilFriday);
  return { start, end: addDays(start, 6) };
}

const lastDay = (row: RaceRow): string => (row.end_date && row.end_date > row.date ? row.end_date : row.date);

const inPeriod = (row: RaceRow, period: Period): boolean =>
  row.status !== "cancelled" && row.date <= period.end && lastDay(row) >= period.start;

function toEntry(row: RaceRow, period: Period): Entry & { belgian: boolean } {
  const code = resolveCountryCode(row.locations?.country);
  const name = (locale: string) =>
    code ? new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code : "";
  return {
    title: row.title.trim(),
    from: row.date < period.start ? period.start : row.date,
    to: lastDay(row) > period.end ? period.end : lastDay(row),
    place: (row.locations?.city || row.locations?.name || row.location || "").trim(),
    country: code && code !== "BE" ? { nl: name("nl"), fr: name("fr") } : null,
    type: row.event_types,
    belgian: code === "BE",
  };
}

/** Rows with the same key and consecutive days are one race of several days. */
const raceKey = (row: RaceRow): string =>
  JSON.stringify([row.event_types?.name ?? null, row.location_id ?? row.title.trim().toLowerCase()]);

/** The races of the period: races of several days combined, Belgian ones first, then by date and title. */
export function selectEntries(rows: RaceRow[], period: Period): Entry[] {
  const open = new Map<string, Entry & { belgian: boolean }>();
  const entries: (Entry & { belgian: boolean })[] = [];

  const sorted = rows.filter((row) => inPeriod(row, period)).sort((a, b) => a.date.localeCompare(b.date));
  for (const row of sorted) {
    const entry = toEntry(row, period);
    const previous = open.get(raceKey(row));
    if (!previous || entry.from > addDays(previous.to, 1)) {
      open.set(raceKey(row), entry);
      entries.push(entry);
      continue;
    }
    if (entry.to > previous.to) previous.to = entry.to;
    // "Round 1" and "Round 2" are one entry, named after the type.
    if (entry.title !== previous.title) previous.title = entry.type?.name ?? previous.title;
  }

  return entries
    .sort((a, b) =>
      Number(b.belgian) - Number(a.belgian) || a.from.localeCompare(b.from) || a.title.localeCompare(b.title, "nl")
    )
    .map(({ belgian: _belgian, ...entry }) => entry);
}

/** What the admin should check before the post goes out: probably wrong or missing data. */
export function findWarnings(rows: RaceRow[], period: Period): string[] {
  return rows.filter((row) => inPeriod(row, period)).flatMap((row) => {
    const warnings: string[] = [];
    if (row.date < period.start || lastDay(row) > period.end) {
      warnings.push(`"${row.title}" runs from ${row.date} to ${lastDay(row)}. Is the end date right?`);
    }
    if (!resolveCountryCode(row.locations?.country)) {
      warnings.push(`"${row.title}" (${row.date}) has no country, so it is listed after the Belgian races.`);
    }
    return warnings;
  });
}
