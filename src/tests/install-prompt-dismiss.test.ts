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
  const { container } = render(InstallPrompt);
  const event = Object.assign(new Event('beforeinstallprompt'), {
    prompt: vi.fn(async () => {}),
    userChoice: new Promise<{ outcome: 'dismissed' }>(() => {}),
  });
  window.dispatchEvent(event);
  await vi.advanceTimersByTimeAsync(3000);
  return container;
}

describe('InstallPrompt dismissal', () => {
  it('stays open when the dialog itself is clicked', async () => {
    await showPrompt();
    const dialog = screen.getByRole('dialog');
    await fireEvent.click(dialog);
    await fireEvent.click(screen.getByRole('heading'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(localStorage.getItem('pwa-install-dismissed')).toBeNull();
  });

  it('closes and remembers the dismissal when the overlay around the dialog is clicked', async () => {
    const container = await showPrompt();
    await fireEvent.click(container.querySelector('.install-prompt-overlay')!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(localStorage.getItem('pwa-install-dismissed')).toBe('true');
  });
});
