import { vi } from 'vitest';

// Stand-in for SvelteKit's `$app/navigation` in unit tests (mocked in src/tests/setup.ts).
// Tests read `goto` (a vi.fn) to see where a component navigated.
export const goto = vi.fn(async () => {});
export const afterNavigate = vi.fn();
export const onNavigate = vi.fn();
