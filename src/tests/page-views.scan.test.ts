import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// GA counts the first page from its config call in src/app.html, and only when that call leaves
// page views on. See "Page views" in docs/analytics.md.
describe('page views', () => {
  it('leaves the first page view on in the GA config', () => {
    const html = readFileSync('src/app.html', 'utf8');
    expect(html).toContain("gtag('config', '__GA_MEASUREMENT_ID__');");
    expect(html).not.toContain('send_page_view');
  });
});
