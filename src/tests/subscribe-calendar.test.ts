import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/svelte';
import SubscribeCalendar from '@features/calendar/SubscribeCalendar.svelte';
import { en } from '../i18n/locales/en';
import { locale } from '../i18n';

const FEED_URL = 'https://bmxkalender.be/calendar.ics';

const setClipboard = (writeText: (text: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

const open = () => {
  locale.setLocale('en');
  render(SubscribeCalendar);
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SubscribeCalendar', () => {
  it('links to Google and Apple Calendar with the production feed', () => {
    open();
    const google = screen.getByText(en.subscribe.google).closest('a')!;
    expect(google.getAttribute('href')).toBe(
      `https://calendar.google.com/calendar/r?cid=${encodeURIComponent('webcal://bmxkalender.be/calendar.ics')}`,
    );
    expect(google.getAttribute('rel')).toBe('noopener noreferrer');
    const apple = screen.getByText(en.subscribe.apple).closest('a')!;
    expect(apple.getAttribute('href')).toBe('webcal://bmxkalender.be/calendar.ics');
    // On bmxkalender.be this link has the page's own host: only a target keeps the router off it.
    expect(apple.getAttribute('target')).toBe('_blank');
    expect(screen.getByText(en.subscribe.delay)).toBeTruthy();
  });

  it('copies the link and confirms it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    open();
    await fireEvent.click(screen.getByText(en.subscribe.copy));
    expect(writeText).toHaveBeenCalledWith(FEED_URL);
    expect(await screen.findByText(en.subscribe.copied)).toBeTruthy();
    expect(screen.queryByLabelText(en.subscribe.linkLabel)).toBeNull();
  });

  it('confirms a second copy again', async () => {
    setClipboard(vi.fn().mockResolvedValue(undefined));
    open();
    const status = screen.getByRole('status');
    await fireEvent.click(screen.getByText(en.subscribe.copy));
    expect(await screen.findByText(en.subscribe.copied)).toBeTruthy();

    const seen: string[] = [];
    new MutationObserver(() => seen.push(status.textContent?.trim() ?? '')).observe(status, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    await fireEvent.click(screen.getByText(en.subscribe.copy));
    await vi.waitFor(() => expect(seen).toContain(''));
    await vi.waitFor(() => expect(status.textContent?.trim()).toBe(en.subscribe.copied));
  });

  it('shows the link as selectable text when the clipboard is unavailable', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    setClipboard(vi.fn().mockRejectedValue(new Error('denied')));
    open();
    await fireEvent.click(screen.getByText(en.subscribe.copy));
    const field = (await screen.findByLabelText(en.subscribe.linkLabel)) as HTMLInputElement;
    expect(field.value).toBe(FEED_URL);
    expect(field.readOnly).toBe(true);
  });
});
