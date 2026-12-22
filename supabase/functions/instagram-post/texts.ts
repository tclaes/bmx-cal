// The Dutch and French text of a post. Pure, so it is unit-tested under Node.
import type { Entry } from "./races.ts";

export type Lang = "nl" | "fr";

/** Instagram's limits. */
export const MAX_CAPTION = 2200;
export const MAX_ALT_TEXT = 1000;

const HASHTAGS = "#bmx #bmxracing #bmxrace #bmxbelgium #bmxkalender";

const TEXTS = {
  nl: { weekend: "Raceweekend", site: "Alle info: bmxkalender.be (link in bio)", more: "andere races" },
  fr: { weekend: "Week-end de course", site: "Toutes les infos : bmxkalender.be (lien en bio)", more: "autres courses" },
} as const;

function format(date: string, lang: Lang, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(lang, { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

const dayNumber = (date: string): string => String(Number(date.slice(8)));

/** "zo" / "dim", without the dot French adds. */
const weekday = (date: string, lang: Lang): string => format(date, lang, { weekday: "short" }).replace(".", "");

const monthName = (date: string, lang: Lang): string => format(date, lang, { month: "long" });

const range = (from: string, to: string): string => (from === to ? from : `${from}–${to}`);

/** The first and last race day of a post. */
export function dateSpan(entries: Entry[]): { from: string; to: string } {
  const from = entries.map((entry) => entry.from).sort()[0];
  const to = entries.map((entry) => entry.to).sort().at(-1)!;
  return { from, to };
}

/** "5–7" */
export const dayRange = (from: string, to: string): string => range(dayNumber(from), dayNumber(to));

/** "maart", or "mei–juni" across two months. */
export const monthRange = (from: string, to: string, lang: Lang): string =>
  range(monthName(from, lang), monthName(to, lang));

/** "vr–zo 5–7" */
const days = (entry: Entry, lang: Lang): string =>
  `${range(weekday(entry.from, lang), weekday(entry.to, lang))} ${dayRange(entry.from, entry.to)}`;

/** "vr–zo · ven–dim 5–7", for the card. */
export const bilingualDays = (entry: Entry): string =>
  `${range(weekday(entry.from, "nl"), weekday(entry.to, "nl"))} · ${days(entry, "fr")}`;

/** "Verona, Italië · Italie", for the card. */
export function bilingualPlace({ place, country }: Entry): string {
  if (!country) return place;
  const names = country.nl === country.fr ? country.nl : `${country.nl} · ${country.fr}`;
  return place ? `${place}, ${names}` : names;
}

/** "zo 7: Regionale wedstrijd Wilrijk", with the place when the title does not name it. */
function line(entry: Entry, lang: Lang): string {
  // "CW Antoing" already says where "Antoing (Péronnes)" is.
  const town = entry.place.split(" (")[0].toLowerCase();
  const inTitle = entry.title.toLowerCase().includes(town);
  const where = [inTitle ? "" : entry.place, entry.country?.[lang] ?? ""].filter(Boolean).join(", ");
  const colon = lang === "fr" ? " :" : ":";
  return `${days(entry, lang)}${colon} ${entry.title}${where ? ` (${where})` : ""}`;
}

/** Runs `build` with as many entries as fit in `max` characters, all of them if possible. */
function fit(entries: Entry[], max: number, build: (shown: Entry[], hidden: number) => string): string {
  for (let count = entries.length; count > 0; count--) {
    const text = build(entries.slice(0, count), entries.length - count);
    if (text.length <= max) return text;
  }
  throw new Error(`Not even one race fits in ${max} characters`);
}

export function buildCaption(entries: Entry[]): string {
  const { from, to } = dateSpan(entries);
  const block = (lang: Lang, shown: Entry[], hidden: number): string =>
    [
      `${TEXTS[lang].weekend} ${dayRange(from, to)} ${monthRange(from, to, lang)}`,
      ...shown.map((entry) => `• ${line(entry, lang)}`),
      ...(hidden > 0 ? [`• + ${hidden} ${TEXTS[lang].more}`] : []),
      TEXTS[lang].site,
    ].join("\n");
  return fit(
    entries,
    MAX_CAPTION,
    (shown, hidden) => [block("nl", shown, hidden), block("fr", shown, hidden), HASHTAGS].join("\n\n"),
  );
}

export function buildAltText(entries: Entry[]): string {
  const { from, to } = dateSpan(entries);
  return fit(entries, MAX_ALT_TEXT, (shown, hidden) => {
    const list = shown.map((entry) => line(entry, "nl")).join("; ");
    const more = hidden > 0 ? `; en ${hidden} ${TEXTS.nl.more}` : "";
    return `${TEXTS.nl.weekend} ${dayRange(from, to)} ${monthRange(from, to, "nl")}. ${list}${more}.`;
  });
}

/** "+ 3 andere races · 3 autres courses", for the card. */
export const moreLabel = (count: number): string => `+ ${count} ${TEXTS.nl.more} · ${count} ${TEXTS.fr.more}`;
