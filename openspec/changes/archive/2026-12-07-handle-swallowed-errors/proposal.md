# Proposal

## Why

Issue #46: the review of #45 found catch blocks that swallow errors silently. When a storage write, an upload or a parse fails, nothing records it, so bugs are hard to diagnose. `docs/coding-styles.md` already describes the rule ("Always handle a catch block"), but nothing enforces it, so new ones keep appearing. ESLint's built-in `no-empty` does not help: it accepts a block that only contains a comment.

## What Changes

- A local ESLint rule, `local/no-swallowed-errors` (`eslint-rules/no-swallowed-errors.js`), switched on as an error for `.ts`, `.js` and `.svelte` files in `src`, because the lint run (`npm run sheriff`) is `eslint src`. Test files in `src/tests/**` are excluded, as for the other lint rules. The config itself is not limited to `src` (it skips only the global ignores, `src/tests/**` and `sheriff.config.ts`), so an `eslint` run over other folders would apply the rule there too. It reports a catch or inline `.catch()` handler that does not reference its error and has no `// ignored: <reason>` comment, and a marker without a reason.
- All 29 current violations fixed:
  - Logged with an area prefix (`console.warn('[selection] ...', error)`) where the app carries on with a fallback: selection, saved calendars, push, bug reports, cookie consent, team members, event locations, service worker registration.
  - Logged as well where the user already sees a translated message (event detail, event list, My calendar, selection bar), which resolves the issue's open question that way.
  - Passed on as `cause` in the CSV, Excel and iCal parsers.
  - Marked `// ignored: <reason>` where dropping the error is right: release checks (offline is normal, the next check retries), non-JSON error bodies in the image and PDF parsers, the non-admin user list, and the sequencing promise in the selection bar.
- `docs/coding-styles.md` names the rule and asks to log the raw error when reporting a translated message.
- One PR instead of the stacked rollout the issue proposed: the fixes are small, and the rule can be switched on right away.

## Capabilities

### New Capabilities

- `error-handling`: catch blocks handle their errors, enforced by lint.

### Modified Capabilities

None.

## Impact

- Code: `eslint.config.js`, `eslint-rules/no-swallowed-errors.js`, 19 files in `src`, `docs/coding-styles.md`, `src/tests/no-swallowed-errors-rule.test.ts`.
- Users see no change. Failures now leave a console warning. New swallowed errors fail `npm run sheriff` in CI.
