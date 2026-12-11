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
    expect(screen.getByText(en.subscribe.apple).closest('a')!.getAttribute('href')).toBe(
      'webcal://bmxkalender.be/calendar.ics',
    );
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
