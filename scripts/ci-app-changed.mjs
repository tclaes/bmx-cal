#!/usr/bin/env node
// Decides whether a pull request changes app code, so CI can skip the E2E suites
// on docs-only changes (see "CI" in docs/contribute.md).
//
// Usage (CI passes the base commit as an environment variable):
//   BASE_SHA=<sha> node scripts/ci-app-changed.mjs
// Writes `app=true` or `app=false` to $GITHUB_OUTPUT. Any doubt (no base, git error,
// empty diff) counts as an app change, so the E2E suites run.

import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// Files that never reach the built app, its tests or its database.
const DOCS_ONLY = [/\.md$/i, /^docs\//, /^openspec\//, /^\.claude\//, /^LICENSE$/];

/** @param {string} file path relative to the repository root */
export function isAppFile(file) {
  return !DOCS_ONLY.some((pattern) => pattern.test(file));
}

/** @param {string[]} files */
export function hasAppChanges(files) {
  return files.length === 0 || files.some(isAppFile);
}

const isMain = Boolean(process.argv[1]) && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isMain) {
  const { BASE_SHA = '', GITHUB_OUTPUT } = process.env;
  let app = true;

  if (!BASE_SHA) {
    console.log('No BASE_SHA: treating this as an app change.');
  } else {
    try {
      // --no-renames lists both sides of a rename, so moving app code into docs/ still
      // counts as an app change.
      const files = execFileSync('git', ['diff', '--name-only', '--no-renames', BASE_SHA, 'HEAD'], { encoding: 'utf8' })
        .split('\n')
        .filter(Boolean);
      app = hasAppChanges(files);
      console.log(`Changed files (${files.length}):\n${files.join('\n')}`);
    } catch (error) {
      console.log(`git diff failed, treating this as an app change: ${error instanceof Error ? error.message : error}`);
    }
  }

  console.log(`App code changed: ${app}`);
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `app=${app}\n`);
}
