import sheriff from '@sheriff-arch/eslint-plugin-sheriff';
import svelteParser from 'svelte-eslint-parser';
import tseslint from 'typescript-eslint';
import { createJiti } from 'jiti';
import { createSvelteBoundariesRule } from './eslint-rules/svelte-boundaries.js';
import { noSwallowedErrorsRule } from './eslint-rules/no-swallowed-errors.js';

const { sheriffConfig } = await createJiti(import.meta.url).import('./sheriff.config.ts');
const local = {
  rules: { 'svelte-boundaries': createSvelteBoundariesRule(sheriffConfig), 'no-swallowed-errors': noSwallowedErrorsRule },
};

// ESLint enforces the Sheriff module boundaries (same rules as `sheriff verify`) and
// `local/no-swallowed-errors` (see "Always handle a catch block" in docs/coding-styles.md).
// The CLI (`npm run sheriff`) does not read .svelte files; this config does.
// Sheriff cannot resolve imports OF .svelte files (skipped in sheriff.config.ts); the local
// `svelte-boundaries` rule applies the same depRules to those imports.
export default [
  { ignores: ['build/**', '.svelte-kit/**', 'node_modules/**', 'supabase/**', 'static/**', 'src/tests/**'] },
  {
    files: ['**/*.ts', '**/*.js'],
    ignores: ['sheriff.config.ts'],
    languageOptions: { parser: tseslint.parser, sourceType: 'module' },
    plugins: { '@sheriff-arch/sheriff': { rules: sheriff.rules }, local },
    rules: {
      '@sheriff-arch/sheriff/dependency-rule': 'error',
      '@sheriff-arch/sheriff/encapsulation': 'error',
      'local/svelte-boundaries': 'error',
      'local/no-swallowed-errors': 'error',
    },
  },
  {
    files: ['**/*.svelte'],
    languageOptions: {
      parser: svelteParser,
      parserOptions: { parser: tseslint.parser, sourceType: 'module' },
    },
    plugins: { '@sheriff-arch/sheriff': { rules: sheriff.rules }, local },
    rules: {
      '@sheriff-arch/sheriff/dependency-rule': 'error',
      '@sheriff-arch/sheriff/encapsulation': 'error',
      'local/svelte-boundaries': 'error',
      'local/no-swallowed-errors': 'error',
    },
  },
];
