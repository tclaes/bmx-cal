## Why

Unknown locations are listed once, ignoring case, but looked up with the exact text. With `Dessel` and `dessel` in one file, only the first shows the match / create / skip choice and a summary in Confirm Import (#130).

## What Changes

- Unknown locations and their choices are looked up ignoring case. The first spelling is shown and created, until the user types another one.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `event-import`: locations that differ only in case share one choice.

## Impact

`src/shared/import/` (`locations.ts`, `import-session.svelte.ts`, `LocationResolver.svelte`, `ConfirmStep.svelte`). No database or API change.
