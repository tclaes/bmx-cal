import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Badges are white text (--badge-fg) on a solid --badge-*-bg color, so every pair must meet
// WCAG AA for normal text. See "Accessibility contrast is preserved" in the color-tokens spec.
const STYLES = join(__dirname, '..', 'styles');
const MIN_CONTRAST = 4.5;

function declarations(file: string): Map<string, string> {
  const css = readFileSync(join(STYLES, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  return new Map([...css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
}

const tokens = new Map([...declarations('palette.css'), ...declarations('colors.css')]);

/** Follows `var(--x)` aliases until it reaches a hex value. */
function resolveHex(name: string): string {
  const value = tokens.get(name);
  if (!value) throw new Error(`${name} is not defined`);
  const alias = /^var\((--[\w-]+)\)$/.exec(value);
  if (alias) return resolveHex(alias[1]);
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) throw new Error(`${name} is not a plain hex color: ${value}`);
  return value;
}

function luminance(hex: string): number {
  const digits = hex.slice(1);
  const full = digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('badge contrast', () => {
  it('computes WCAG contrast', () => {
    expect(contrast('#000', '#fff')).toBeCloseTo(21, 5);
    expect(contrast('#3b82f6', '#fff')).toBeLessThan(MIN_CONTRAST);
  });

  const backgrounds = [...tokens.keys()].filter((name) => /^--badge-[\w-]+-bg$/.test(name));

  it('finds the badge backgrounds', () => {
    expect(backgrounds).toEqual(
      expect.arrayContaining(['--badge-default-bg', '--badge-success-bg', '--badge-warning-bg', '--badge-error-bg']),
    );
  });

  it.each(backgrounds)('%s meets 4.5:1 with the badge text color', (bg) => {
    expect(contrast(resolveHex(bg), resolveHex('--badge-fg'))).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });
});
