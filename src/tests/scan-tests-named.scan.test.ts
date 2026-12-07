import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// CI runs only the unit tests that import changed files (`vitest --changed`), plus every
// `*.scan.test.ts`. A test that reads files from disk has no import link to them, so it
// must carry the `.scan.test.ts` suffix or a change to those files would skip it.
const DISK_READ = /\b(readFileSync|readdirSync|statSync|readFile|readdir)\b/;

describe('tests that read files from disk', () => {
  it('are named *.scan.test.ts', () => {
    const offenders = readdirSync(__dirname, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.test.ts') && !file.endsWith('.scan.test.ts'))
      .filter((file) => DISK_READ.test(readFileSync(join(__dirname, file), 'utf8')));

    expect(offenders).toEqual([]);
  });
});
