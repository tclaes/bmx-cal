// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PALETTE, PLATES } from '../../supabase/functions/instagram-post/card';

/** The Instagram card cannot read the app's CSS, so its colors are copies. This keeps them equal. */

describe('Instagram card colors', () => {
  const css = (file: string) => readFileSync(resolve(__dirname, '../styles', file), 'utf8');

  it('uses the colors of palette.css', () => {
    const palette = css('palette.css');
    for (const [name, value] of Object.entries(PALETTE)) {
      expect(palette, name).toContain(`--palette-${name}: ${value};`);
    }
  });

  it('draws the plates in the colors of colors.css', () => {
    const colors = css('colors.css');
    for (const [key, { bg, fg, stripe }] of Object.entries(PLATES)) {
      expect(colors).toContain(`--race-${key}-bg: var(--palette-${bg});`);
      expect(colors).toContain(`--race-${key}-fg: var(--palette-${fg});`);
      const declared = colors.split(`--race-${key}-stripe:`)[1]!.split(';')[0]!;
      const used = typeof stripe === 'string' ? [stripe] : stripe.map(([, color]) => color);
      const inCss = [...declared.matchAll(/--palette-([\w-]+)/g)].map((match) => match[1]);
      expect([...new Set(used)], key).toEqual([...new Set(inCss)]);
    }
  });
});
