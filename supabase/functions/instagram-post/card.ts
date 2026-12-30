// The card image of a post, as SVG. Pure, so it is unit-tested under Node; render.ts turns it into a JPEG.
import { getTypeStyle, type RaceTypeKey, type TypeStyleSource } from "../_shared/race-type.ts";
import type { Entry } from "./races.ts";
import { bilingualDays, bilingualPlace, dateSpan, dayRange, monthRange, moreLabel } from "./texts.ts";
import { escapeMarkup } from "./utils.ts";

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

/** Copies of the primitives in src/styles/palette.css, which an edge function cannot read. A test compares them. */
export const PALETTE = {
  white: "#fff",
  black: "#000",
  "near-black": "#111",
  "ink-50": "#f3f5f7",
  "ink-300": "#b4bcc8",
  "ink-400": "#9aa3b2",
  "ink-650": "#2c333d",
  "ink-800": "#1e232b",
  "ink-900": "#14171c",
  "cyan-200": "#8fd0f2",
  "cyan-500": "#1c9ad6",
  "sky-500": "#2aa5e0",
  "blue-50": "#def",
  "blue-600": "#1f4fd8",
  "purple-500": "#8a4fd8",
  "orange-400": "#ff8a3d",
  "orange-500": "#ff7a2b",
  "orange-600": "#f26b1d",
  "yellow-300": "#ffe922",
  "yellow-400": "#ffd500",
  "green-400": "#35d07f",
  "red-600": "#e11d2a",
  "red-700": "#c81e2b",
} as const;

type Color = keyof typeof PALETTE;
/** One color, or the stops of a left-to-right gradient (offset in percent). */
type Stripe = Color | [offset: number, color: Color][];

/** The race type plates, as in src/styles/colors.css (`--race-*`). */
export const PLATES: Record<RaceTypeKey, { bg: Color; fg: Color; stripe: Stripe }> = {
  cv: { bg: "yellow-300", fg: "near-black", stripe: "near-black" },
  tc: {
    bg: "blue-50",
    fg: "near-black",
    stripe: [[0, "near-black"], [33, "near-black"], [33, "yellow-300"], [66, "yellow-300"], [66, "red-600"]],
  },
  cw: { bg: "red-700", fg: "white", stripe: "yellow-400" },
  "3nc": {
    bg: "white",
    fg: "near-black",
    stripe: [
      [0, "near-black"], [30, "near-black"], [30, "white"], [36, "white"], [36, "near-black"],
      [64, "near-black"], [64, "white"], [70, "white"], [70, "near-black"],
    ],
  },
  ec: { bg: "blue-600", fg: "white", stripe: "white" },
  wc: {
    bg: "white",
    fg: "near-black",
    stripe: [
      [0, "red-600"], [20, "orange-500"], [40, "yellow-300"], [60, "green-400"], [80, "sky-500"], [100, "purple-500"],
    ],
  },
  unknown: { bg: "ink-650", fg: "ink-50", stripe: "ink-400" },
};

/** The most blocks on a card. With more entries, the last block only says how many are left. */
export const MAX_BLOCKS = 5;

const MARGIN = 76;
const LIST = { top: 540, height: 600, maxBlock: 248 };

/** An upper estimate of a text's width in Barlow (Condensed), in em: there is no font measuring here. */
function widthInEm(text: string, condensed: boolean): number {
  let width = 0;
  for (const char of text) {
    if (/[ .,:;'’()|!ijl·-]/.test(char)) width += 0.27;
    else if (/[mwMW&@%]/.test(char)) width += 0.68;
    else if (/[a-z]/.test(char.normalize("NFD")[0])) width += 0.44;
    else width += 0.5;
  }
  return condensed ? width : width * 1.35;
}

/** Shrinks the text to the width, to 70% at most; after that it is cut off. */
function fitText(text: string, size: number, maxWidth: number, condensed = true): { text: string; size: number } {
  const needed = widthInEm(text, condensed) * size;
  if (needed <= maxWidth) return { text, size };
  const smaller = Math.max(size * 0.7, (size * maxWidth) / needed);
  let shown = text;
  while (widthInEm(shown, condensed) * smaller > maxWidth) shown = shown.replace(/…$/, "").slice(0, -1).trimEnd() + "…";
  return { text: shown, size: smaller };
}

interface TextStyle {
  size: number;
  color: Color;
  /** Barlow for the small lines, Barlow Condensed for everything else. */
  font?: "Barlow" | "Barlow Condensed";
  anchor?: "start" | "middle" | "end";
  spacing?: number;
}

function textAt(x: number, y: number, text: string, style: TextStyle): string {
  const { size, color, font = "Barlow Condensed", anchor = "start", spacing = 0 } = style;
  const weight = font === "Barlow" ? 500 : 700;
  return `<text x="${x}" y="${y}" font-family="${font}" font-weight="${weight}" font-size="${size.toFixed(1)}" ` +
    `fill="${PALETTE[color]}" text-anchor="${anchor}" letter-spacing="${spacing}">${escapeMarkup(text)}</text>`;
}

/** Flat top, rear edge raked along the seat tube, round lower corners: `--plate-shape` of TypeLabel.svelte. */
const PLATE_SHAPE =
  "M.05 0H.95Q1 0 .99 .09L.87 .86Q.85 1 .74 1H.11Q.03 1 .025 .86L0 .1Q0 0 .05 0Z";

/** A type plate with its top left corner at (x, y); `em` is its font size, as in TypeLabel.svelte. */
function plate(x: number, y: number, em: number, type: TypeStyleSource | null, id: string): string {
  const style = getTypeStyle(type);
  const shape = (inset: number, fill: string, opacity = 1) =>
    `<path d="${PLATE_SHAPE}" transform="translate(${x + inset * em} ${y + inset * em}) ` +
    `scale(${(3.7 - 2 * inset) * em} ${(2.2 - 2 * inset) * em})" fill="${escapeMarkup(fill)}" fill-opacity="${opacity}"/>`;

  const look = PLATES[style.key === "custom" ? "unknown" : style.key];
  const bg = style.color ?? PALETTE[look.bg];
  const fg = style.key === "custom" ? PALETTE[style.text === "dark" ? "black" : "white"] : PALETTE[look.fg];

  let rim: string;
  if (style.key === "custom") rim = shape(0.06, bg) + shape(0.06, fg, 0.45);
  else if (typeof look.stripe === "string") rim = shape(0.06, PALETTE[look.stripe]);
  else {
    const stops = look.stripe.map(([offset, color]) => `<stop offset="${offset}%" stop-color="${PALETTE[color]}"/>`);
    rim = `<linearGradient id="${id}">${stops.join("")}</linearGradient>` + shape(0.06, `url(#${id})`);
  }

  const size = (style.code.length > 2 ? 1.1 : 1.25) * em;
  const code = `<text x="${x + 1.76 * em}" y="${y + 1.1 * em + size * 0.35}" font-family="Barlow Condensed ExtraBold" ` +
    `font-weight="800" font-style="italic" font-size="${size}" fill="${escapeMarkup(fg)}" text-anchor="middle">` +
    `${escapeMarkup(style.code)}</text>`;
  return shape(0, bg) + rim + shape(0.26, bg) + code;
}

const blockBackground = (y: number, height: number): string =>
  `<rect x="${MARGIN}" y="${y}" width="${CARD_WIDTH - 2 * MARGIN}" height="${height}" rx="${Math.min(28, height / 5)}" ` +
  `fill="${PALETTE["ink-800"]}" stroke="${PALETTE["ink-650"]}" stroke-width="2"/>`;

function raceBlock(entry: Entry, y: number, height: number, index: number): string {
  // Below this height three lines become unreadable, so the days and the place share one.
  const compact = height < 170;
  const scale = Math.max(height / LIST.maxBlock, 0.8);
  const em = compact ? 30 : 44 * scale;
  const plateX = MARGIN + (compact ? 28 : 42);
  const x = plateX + 3.7 * em + (compact ? 28 : 38);
  const width = CARD_WIDTH - MARGIN - 36 - x;
  const middle = y + height / 2;

  const title = fitText(entry.title, compact ? 46 : 64 * scale, width);
  const parts = [blockBackground(y, height), plate(plateX, middle - 1.1 * em, em, entry.type, `plate-${index}`)];
  if (compact) {
    const days = bilingualDays(entry);
    const daysWidth = widthInEm(days, true) * 30;
    const place = fitText(bilingualPlace(entry), 27, width - daysWidth - 16, false);
    parts.push(
      textAt(x, middle - 4, title.text, { size: title.size, color: "ink-50" }),
      `<text x="${x}" y="${middle + 34}" font-family="Barlow Condensed" font-weight="700" font-size="30" ` +
        `fill="${PALETTE["orange-400"]}">${escapeMarkup(days)}<tspan dx="16" font-family="Barlow" font-weight="500" ` +
        `font-size="${place.size.toFixed(1)}" fill="${PALETTE["ink-300"]}">${escapeMarkup(place.text)}</tspan></text>`,
    );
    return parts.join("");
  }
  const place = fitText(bilingualPlace(entry), 34 * scale, width, false);
  parts.push(
    textAt(x, middle - 48 * scale, bilingualDays(entry), { size: 38 * scale, color: "orange-400" }),
    textAt(x, middle + 24 * scale, title.text, { size: title.size, color: "ink-50" }),
    textAt(x, middle + 78 * scale, place.text, { size: place.size, color: "ink-300", font: "Barlow" }),
  );
  return parts.join("");
}

function moreBlock(count: number, y: number, height: number): string {
  const style: TextStyle = { size: 42, color: "ink-50", anchor: "middle" };
  return blockBackground(y, height) + textAt(CARD_WIDTH / 2, y + height / 2 + 14, moreLabel(count), style);
}

/** The races, centred between the header and the footer; the blocks shrink when there are more than two. */
function raceList(entries: Entry[]): string {
  const blocks = Math.min(entries.length, MAX_BLOCKS);
  const gap = blocks > 2 ? 18 : 30;
  const height = Math.min(LIST.maxBlock, (LIST.height - gap * (blocks - 1)) / blocks);
  const top = LIST.top + (LIST.height - blocks * height - (blocks - 1) * gap) / 2;
  const y = (index: number) => top + index * (height + gap);

  if (entries.length <= MAX_BLOCKS) return entries.map((entry, i) => raceBlock(entry, y(i), height, i)).join("");
  const shown = entries.slice(0, MAX_BLOCKS - 1);
  return shown.map((entry, i) => raceBlock(entry, y(i), height, i)).join("") +
    moreBlock(entries.length - shown.length, y(MAX_BLOCKS - 1), height);
}

/** Diagonal stripes in the top right corner that fade out downwards, as in the next race hero of the app. */
function stripes(): string {
  const lines = Array.from({ length: 6 }, (_, i) => {
    const x = 768 + i * 85;
    return `<path d="M${x} 0h42L${x - 162} 560h-42Z"/>`;
  });
  return `<linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="560">` +
    `<stop offset="50%" stop-color="${PALETTE.white}" stop-opacity=".045"/>` +
    `<stop offset="95%" stop-color="${PALETTE.white}" stop-opacity="0"/></linearGradient>` +
    `<g fill="url(#fade)">${lines.join("")}</g>`;
}

/** The app's logo (static/favicon.svg) without its background, in a 100 × 100 box. */
function logo(x: number, y: number, size: number): string {
  const teeth = Array.from(
    { length: 12 },
    (_, i) => `<rect x="46" y="1" width="8" height="9" rx="2" transform="rotate(${i * 30} 50 50)"/>`,
  );
  return `<g transform="translate(${x} ${y}) scale(${size / 100})">` +
    `<circle cx="50" cy="50" r="40" fill="none" stroke="${PALETTE["cyan-500"]}" stroke-width="6"/>` +
    `<g fill="${PALETTE["cyan-500"]}">${teeth.join("")}</g>` +
    `<rect x="35" y="36" width="30" height="28" rx="4" fill="${PALETTE["ink-50"]}"/>` +
    `<path d="M35 40a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v5H35z" fill="${PALETTE["orange-600"]}"/>` +
    `<circle cx="58.5" cy="58" r="2.6" fill="${PALETTE["orange-600"]}"/></g>`;
}

export function buildCard(entries: Entry[]): string {
  const { from, to } = dateSpan(entries);
  const months = `${monthRange(from, to, "nl")} · ${monthRange(from, to, "fr")}`.toUpperCase();
  const month = fitText(months, 84, CARD_WIDTH - 2 * MARGIN);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}">` +
    `<rect width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="${PALETTE["ink-900"]}"/>` +
    stripes() +
    textAt(MARGIN, 124, "RACEWEEKEND · WEEK-END DE COURSE", { size: 40, color: "cyan-200", spacing: 2.4 }) +
    textAt(MARGIN, 365, dayRange(from, to), { size: 250, color: "ink-50", spacing: -2.5 }) +
    textAt(MARGIN, 470, month.text, { size: month.size, color: "orange-500" }) +
    raceList(entries) +
    logo(MARGIN, 1194, 84) +
    textAt(MARGIN + 108, 1256, "bmxkalender.be", { size: 50, color: "ink-50" }) +
    textAt(CARD_WIDTH - MARGIN, 1248, "Alle races · Toutes les courses", {
      size: 30,
      color: "ink-400",
      font: "Barlow",
      anchor: "end",
    }) +
    `</svg>`;
}
