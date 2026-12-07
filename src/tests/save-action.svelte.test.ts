import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { authStore } from '@core/stores';
import { createSaveAction } from '../features/calendar/save-action.svelte';

type SaveAction = ReturnType<typeof createSaveAction>;

/** A toggle whose calls finish only when the test says so. */
function deferredToggle() {
  const calls: { resolve: () => void; reject: (e: Error) => void }[] = [];
  const toggle = vi.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        calls.push({ resolve, reject });
      }),
  );
  return { toggle, calls };
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const user = (id: string) => ({ id, email: `${id}@example.test`, role: 'user', managedTeams: [] }) as any;

let current = 'A';
let cleanup: (() => void) | undefined;

function setup(toggle: (id: string) => Promise<unknown>): SaveAction {
  let action!: SaveAction;
  cleanup = $effect.root(() => {
    action = createSaveAction({ isCurrent: (id) => id === current, toggle, message: () => 'Failed' });
  });
  return action;
}

beforeEach(() => {
  current = 'A';
  authStore.setUser(user('u1'));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  cleanup?.();
  vi.restoreAllMocks();
});

describe('createSaveAction', () => {
  it('shows the error when the account rejects the save, and clears it on a later success', async () => {
    const { toggle, calls } = deferredToggle();
    const action = setup(toggle);

    const first = action.save('A');
    calls[0].reject(new Error('rejected'));
    await first;
    expect(action.error).toBe('Failed');

    const second = action.save('A');
    calls[1].resolve();
    await second;
    expect(action.error).toBe('');
  });

  it('ignores the result when another race was requested meanwhile', async () => {
    const { toggle, calls } = deferredToggle();
    const action = setup(toggle);

    const pending = action.save('A');
    current = 'B';
    calls[0].reject(new Error('late'));
    await pending;
    expect(action.error).toBe('');
  });

  it('only counts the latest of overlapping saves', async () => {
    const { toggle, calls } = deferredToggle();
    const action = setup(toggle);

    const older = action.save('A');
    const newer = action.save('A');
    calls[1].resolve();
    await newer;
    calls[0].reject(new Error('older failed late'));
    await older;
    expect(action.error).toBe('');
  });

  it('ignores a result from another account', async () => {
    const { toggle, calls } = deferredToggle();
    const action = setup(toggle);

    const pending = action.save('A');
    authStore.setUser(user('u2'));
    calls[0].reject(new Error('late'));
    await pending;
    expect(action.error).toBe('');
  });

  it('ignores a result from before signing out and back in as the same user', async () => {
    const { toggle, calls } = deferredToggle();
    const action = setup(toggle);
    await flush();

    const pending = action.save('A');
    authStore.setUser(null);
    authStore.setUser(user('u1'));
    calls[0].reject(new Error('late'));
    await pending;
    expect(action.error).toBe('');
  });

  it('clears the error when the account changes', async () => {
    const action = setup(vi.fn(async () => Promise.reject(new Error('no'))));
    await flush();
    await action.save('A');
    expect(action.error).toBe('Failed');

    authStore.setUser(null);
    expect(action.error).toBe('');
  });

  it('ignores a late result after reset, even when the same race opens again (A, B, A)', async () => {
    const { toggle, calls } = deferredToggle();
    const action = setup(toggle);

    const pending = action.save('A');
    current = 'B';
    action.reset();
    current = 'A';
    action.reset();
    calls[0].reject(new Error('late'));
    await pending;
    expect(action.error).toBe('');
  });

  it('clears the error on reset', async () => {
    const action = setup(vi.fn(async () => Promise.reject(new Error('no'))));
    await action.save('A');
    action.reset();
    expect(action.error).toBe('');
  });
});
