export type RaceTypeKey = 'cv' | 'tc' | 'cw' | '3nc' | 'ec' | 'wc' | 'unknown';

const BY_NAME: Record<string, RaceTypeKey> = {
  'cycling vlaanderen': 'cv',
  'belgian cycling': 'tc',
  'wallonie cycling': 'cw',
  '3 nations cup': '3nc',
  'european cup': 'ec',
  'world cup': 'wc',
};

const KNOWN: RaceTypeKey[] = ['cv', 'tc', 'cw', '3nc', 'ec', 'wc'];

/** Resolves an event type name ("European Cup") or code ("EC") to a token key. */
export function getRaceTypeKey(type: string | null | undefined): RaceTypeKey {
  const normalized = (type ?? '').trim().toLowerCase();
  if (BY_NAME[normalized]) return BY_NAME[normalized];
  return (KNOWN as string[]).includes(normalized) ? (normalized as RaceTypeKey) : 'unknown';
}

/** Short label for a type: the code for known types, first 3 letters otherwise. */
export function getRaceTypeCode(type: string | null | undefined): string {
  const key = getRaceTypeKey(type);
  if (key !== 'unknown') return key.toUpperCase();
  return (type ?? '').trim().substring(0, 3).toUpperCase();
}

/** Longest event type name. The AI prompt and the admin form share it so names stay distinguishable. */
export const MAX_EVENT_TYPE_NAME = 80;

/** The fields of an event type that decide how its label looks. */
export interface TypeStyleSource {
  name: string;
  short_code?: string | null;
  color_code?: string | null;
  /** False for a built-in type that still uses its design tokens. */
  custom_color?: boolean | null;
}

export interface TypeStyle {
  /** Token key for built-in styling, or `custom` when the label is drawn from `color`. */
  key: RaceTypeKey | 'custom';
  code: string;
  /** The stored color, only for `custom`. Applied through a custom property, never as a literal. */
  color: string | null;
  /** Which text token reads best on `color`. */
  text: 'light' | 'dark';
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** WCAG relative luminance of a hex color, or null when it is not a hex color. */
export function relativeLuminance(hex: string): number | null {
  const m = HEX.exec(hex.trim());
  if (!m) return null;
  let h = m[1]!;
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Black or white text, whichever contrasts more with the background. The worse of the two
 * best cases is 4.58:1, so any color gives at least 4.5:1.
 */
export function readableText(hex: string): 'light' | 'dark' {
  const lum = relativeLuminance(hex);
  if (lum === null) return 'light';
  const contrastWithBlack = (lum + 0.05) / 0.05;
  const contrastWithWhite = 1.05 / (lum + 0.05);
  return contrastWithBlack >= contrastWithWhite ? 'dark' : 'light';
}

/** How a type's label looks: tokens for untouched built-in types, the stored color otherwise. */
export function getTypeStyle(type: TypeStyleSource | null | undefined): TypeStyle {
  const name = type?.name ?? '';
  const shortCode = (type?.short_code ?? '').trim();
  const tokenKey = getRaceTypeKey(shortCode) !== 'unknown' ? getRaceTypeKey(shortCode) : getRaceTypeKey(name);
  const code = shortCode ? shortCode.toUpperCase() : getRaceTypeCode(name);
  const color = (type?.color_code ?? '').trim();
  const useTokens = tokenKey !== 'unknown' && type?.custom_color !== true;
  if (useTokens) return { key: tokenKey, code, color: null, text: 'light' };
  if (type && HEX.test(color)) return { key: 'custom', code, color, text: readableText(color) };
  return { key: 'unknown', code, color: null, text: 'light' };
}

/** Starting color for a new event type: the primary palette color, read from the design tokens. */
export function defaultTypeColor(): string {
  if (typeof document === 'undefined') return '';
  const value = getComputedStyle(document.documentElement).getPropertyValue('--palette-cyan-500').trim();
  return HEX.test(value) ? value : '';
}
