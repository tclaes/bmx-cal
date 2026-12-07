import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import type { Writable } from 'svelte/store';

// The real update store only changes through release checks; a plain store lets a test show
// a required update directly.
const update = vi.hoisted(() => ({ store: null as unknown as Writable<{ state: string }> }));
vi.mock('@core/stores', async (orig) => {
  const actual = await orig<typeof import('@core/stores')>();
  const { writable } = await import('svelte/store');
  update.store = writable({ state: 'none' });
  return { ...actual, updateStore: update.store };
});

import InstallPrompt from '../layout/InstallPrompt.svelte';
import { locale } from '../i18n';

beforeEach(() => {
  update.store.set({ state: 'none' });
  locale.setLocale('en');
  localStorage.clear();
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function offerInstall() {
  render(InstallPrompt);
  const event = Object.assign(new Event('beforeinstallprompt'), {
    prompt: vi.fn(async () => {}),
    userChoice: new Promise<{ outcome: 'dismissed' }>(() => {}),
  });
  window.dispatchEvent(event);
  await vi.advanceTimersByTimeAsync(3000);
}

async function showPrompt() {
  await offerInstall();
  const dialog = screen.getByRole('dialog') as HTMLDialogElement;
  expect(dialog.open).toBe(true);
  return dialog;
}

describe('InstallPrompt', () => {
  it('opens as a modal dialog', async () => {
    const dialog = await showPrompt();
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.dataset.modal).toBe('true'); // set by the showModal() shim in setup.ts
  });

  it('stays open when the prompt\'s own content is clicked', async () => {
    const dialog = await showPrompt();
    await fireEvent.click(screen.getByRole('heading'));
    await fireEvent.click(dialog.querySelector('.install-prompt__panel')!);
    expect(dialog.open).toBe(true);
    expect(localStorage.getItem('pwa-install-dismissed')).toBeNull();
  });

  it('closes and remembers the dismissal on a backdrop click', async () => {
    const dialog = await showPrompt();
    await fireEvent.click(dialog); // a click on the backdrop targets the dialog element itself
    expect(dialog.open).toBe(false);
    expect(localStorage.getItem('pwa-install-dismissed')).toBe('true');
  });

  it('closes and remembers the dismissal on Escape', async () => {
    const dialog = await showPrompt();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    dialog.close(); // the browser closes the dialog after an unprevented cancel
    await vi.advanceTimersByTimeAsync(0);
    expect(dialog.open).toBe(false);
    expect(localStorage.getItem('pwa-install-dismissed')).toBe('true');
  });

  it('waits while a required update is shown, and opens once it is gone', async () => {
    update.store.set({ state: 'mandatory' });
    await offerInstall();
    const dialog = screen.getByRole('dialog', { hidden: true }) as HTMLDialogElement;
    expect(dialog.open).toBe(false);
    update.store.set({ state: 'none' });
    await vi.advanceTimersByTimeAsync(0);
    expect(dialog.open).toBe(true);
  });
});
