import { describe, it, expect } from 'vitest';
import { hasAppChanges, isAppFile } from '../../scripts/ci-app-changed.mjs';

describe('isAppFile', () => {
  it('treats docs, specs and markdown as docs-only', () => {
    for (const file of ['README.md', 'docs/contribute.md', 'openspec/specs/x/spec.md', '.claude/settings.json', 'supabase/functions/a/README.md']) {
      expect(isAppFile(file), file).toBe(false);
    }
  });

  it('treats code, config, workflows and migrations as app files', () => {
    for (const file of ['src/routes/+page.svelte', 'package.json', '.github/workflows/ci.yml', 'supabase/migrations/1.sql', 'e2e/specs/admin.spec.ts', 'static/manifest.json']) {
      expect(isAppFile(file), file).toBe(true);
    }
  });
});

describe('hasAppChanges', () => {
  it('is false only when every changed file is docs-only', () => {
    expect(hasAppChanges(['docs/a.md', 'openspec/b.md'])).toBe(false);
    expect(hasAppChanges(['docs/a.md', 'src/hooks.client.ts'])).toBe(true);
  });

  it('treats an empty diff as an app change, so E2E runs when in doubt', () => {
    expect(hasAppChanges([])).toBe(true);
  });
});
