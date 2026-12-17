import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/svelte';

const { getToken, resetToken } = vi.hoisted(() => ({ getToken: vi.fn(), resetToken: vi.fn() }));

vi.mock('@core/services', async (orig) => {
  const actual = await orig<typeof import('@core/services')>();
  return { ...actual, calendarFeedService: { ...actual.calendarFeedService, getToken, resetToken } };
});

import SubscribeMyCalendar from '@features/my-events/SubscribeMyCalendar.svelte';
import { en } from '../i18n/locales/en';
import { fr } from '../i18n/locales/fr';
import { locale } from '../i18n';

const TOKEN = 'T'.repeat(43);
const NEW_TOKEN = 'N'.repeat(43);
const feedUrl = (token: string) => `https://bmxkalender.be/feed/${token}/calendar.ics`;

const setClipboard = (writeText: (text: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

const details = () => document.querySelector('details')!;

async function toggle(open: boolean) {
  details().open = open;
  await fireEvent(details(), new Event('toggle'));
}

async function openBlock() {
  render(SubscribeMyCalendar);
  await toggle(true);
  await screen.findByText(en.subscribe.copy);
}

/** Closes the confirmation the way its buttons do (form method="dialog" sets returnValue). */
async function answerReset(choice: 'reset' | 'cancel') {
  await fireEvent.click(within(details()).getByText(en.mySubscribe.reset));
  const dialog = document.querySelector('dialog')!;
  expect(dialog.dataset.modal).toBe('true');
  expect(document.activeElement?.textContent).toBe(en.mySubscribe.resetCancel);
  dialog.returnValue = choice;
  dialog.close();
}

beforeEach(() => {
  locale.setLocale('en');
  getToken.mockReset().mockResolvedValue(TOKEN);
  resetToken.mockReset().mockResolvedValue(NEW_TOKEN);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SubscribeMyCalendar', () => {
  it('asks for the link only when opened, then links to the personal feed', async () => {
    render(SubscribeMyCalendar);
    expect(getToken).not.toHaveBeenCalled();
    await toggle(true);

    expect(getToken).toHaveBeenCalledWith('en');
    const apple = (await screen.findByText(en.subscribe.apple)).closest('a')!;
    expect(apple.getAttribute('href')).toBe(`webcal://bmxkalender.be/feed/${TOKEN}/calendar.ics`);
    const google = screen.getByText(en.subscribe.google).closest('a')!;
    expect(google.getAttribute('href')).toBe(
      `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(`webcal://bmxkalender.be/feed/${TOKEN}/calendar.ics`)}`,
    );
    expect(screen.getByText(en.mySubscribe.personal)).toBeTruthy();
  });

  it('stores the current language each time it is opened', async () => {
    await openBlock();
    await toggle(false);
    locale.setLocale('fr');
    await toggle(true);
    expect(getToken).toHaveBeenLastCalledWith('fr');
    expect(await screen.findByText(fr.mySubscribe.personal)).toBeTruthy();
  });

  it('says so when the link cannot be loaded', async () => {
    getToken.mockRejectedValue(new Error('down'));
    render(SubscribeMyCalendar);
    await toggle(true);
    expect(await screen.findByText(en.mySubscribe.loadFailed)).toBeTruthy();
    expect(screen.queryByText(en.subscribe.copy)).toBeNull();
  });

  it('copies the personal link and confirms it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    await openBlock();
    await fireEvent.click(screen.getByText(en.subscribe.copy));
    expect(writeText).toHaveBeenCalledWith(feedUrl(TOKEN));
    expect(await screen.findByText(en.subscribe.copied)).toBeTruthy();
  });

  it('shows the link in a field when copying fails', async () => {
    setClipboard(vi.fn().mockRejectedValue(new Error('denied')));
    await openBlock();
    await fireEvent.click(screen.getByText(en.subscribe.copy));
    expect(await screen.findByText(en.subscribe.copyFailed)).toBeTruthy();
    expect((screen.getByLabelText(en.subscribe.linkLabel) as HTMLInputElement).value).toBe(feedUrl(TOKEN));
  });

  it('resets the link after confirmation and shows the new one', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    await openBlock();
    await answerReset('reset');

    expect(await screen.findByText(en.mySubscribe.resetDone)).toBeTruthy();
    expect(resetToken).toHaveBeenCalledWith('en');
    expect(screen.getByText(en.subscribe.apple).closest('a')!.getAttribute('href'))
      .toBe(`webcal://bmxkalender.be/feed/${NEW_TOKEN}/calendar.ics`);
    await fireEvent.click(screen.getByText(en.subscribe.copy));
    expect(writeText).toHaveBeenCalledWith(feedUrl(NEW_TOKEN));
  });

  it('keeps the link when the reset is cancelled', async () => {
    await openBlock();
    await answerReset('cancel');
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(resetToken).not.toHaveBeenCalled();
    expect(screen.getByText(en.subscribe.apple).closest('a')!.getAttribute('href'))
      .toBe(`webcal://bmxkalender.be/feed/${TOKEN}/calendar.ics`);
  });

  it('says so when the reset fails, and keeps the old link', async () => {
    resetToken.mockRejectedValue(new Error('down'));
    await openBlock();
    await answerReset('reset');
    expect(await screen.findByText(en.mySubscribe.resetFailed)).toBeTruthy();
    await waitFor(() => expect(screen.getByText(en.subscribe.apple).closest('a')!.getAttribute('href'))
      .toBe(`webcal://bmxkalender.be/feed/${TOKEN}/calendar.ics`));
  });
});
