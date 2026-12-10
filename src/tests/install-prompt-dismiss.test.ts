import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import InstallPrompt from '../layout/InstallPrompt.svelte';
import { locale } from '../i18n';

beforeEach(() => {
  locale.setLocale('en');
  localStorage.clear();
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function showPrompt() {
  render(InstallPrompt);
  const event = Object.assign(new Event('beforeinstallprompt'), {
    prompt: vi.fn(async () => {}),
    userChoice: new Promise<{ outcome: 'dismissed' }>(() => {}),
  });
  window.dispatchEvent(event);
  await vi.advanceTimersByTimeAsync(3000);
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
});
