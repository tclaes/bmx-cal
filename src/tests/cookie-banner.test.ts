import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { cookieBanner, loadAnalyticsChoice, openCookieSettings, type TcData } from '@shared/utils';
import CookieBanner from '../layout/CookieBanner.svelte';
import { locale } from '../i18n';
import { fakeGoogleFc } from './fake-google-fc';

const KEY = 'bmx-cookie-consent';
const store = (analytics: string) => localStorage.setItem(KEY, JSON.stringify({ analytics, decidedAt: '2026-12-01T00:00:00Z' }));

let gtag: ReturnType<typeof vi.fn>;
const showRevocationMessage = vi.fn();

// Google's CMP as loaded. The app asks it once per page, so all tests share it.
let listener: (data: TcData, ok: boolean) => void = () => {};
fakeGoogleFc(showRevocationMessage);
window.__tcfapi = (_command, _version, cb) => {
  listener = cb;
};
const report = (data: TcData) => listener(data, true);

const banner = () => screen.queryByRole('dialog', { name: 'Analytics cookies' });
const update = (analytics_storage: string) => ['consent', 'update', { analytics_storage }];

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  locale.setLocale('en');
  cookieBanner.set('closed');
  showRevocationMessage.mockClear();
  // What Google reports while it has no message to serve: no eventStatus.
  report({ gdprApplies: true });
  gtag = vi.fn();
  window.gtag = gtag as unknown as typeof window.gtag;
});

afterEach(() => {
  vi.useRealTimers();
});

describe('CookieBanner', () => {
  it('asks a visitor without a choice, once Google has had time to show its message', async () => {
    render(CookieBanner);
    await vi.advanceTimersByTimeAsync(2000);
    expect(banner()).toBeNull();
    await vi.advanceTimersByTimeAsync(2000);
    expect(banner()).toBeInTheDocument();
    expect(gtag).not.toHaveBeenCalled();
  });

  it.each([
    ['Accept', 'granted'],
    ['Reject', 'denied'],
  ])('%s sends and stores the choice for analytics only', async (button, choice) => {
    render(CookieBanner);
    await vi.advanceTimersByTimeAsync(4000);
    await fireEvent.click(screen.getByRole('button', { name: button }));
    expect(gtag.mock.calls).toEqual([update(choice)]);
    expect(loadAnalyticsChoice()).toBe(choice);
    expect(banner()).toBeNull();
  });

  it('applies an earlier choice at once and does not ask again', async () => {
    store('granted');
    render(CookieBanner);
    expect(gtag.mock.calls).toEqual([update('granted')]);
    await vi.advanceTimersByTimeAsync(4000);
    expect(banner()).toBeNull();
  });

  it('asks again when the stored choice is unreadable', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(KEY, '{not json');
    render(CookieBanner);
    await vi.advanceTimersByTimeAsync(4000);
    expect(banner()).toBeInTheDocument();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('opens from Cookie settings, so an earlier choice can change', async () => {
    store('granted');
    render(CookieBanner);
    openCookieSettings();
    await vi.advanceTimersByTimeAsync(0);
    await fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    expect(loadAnalyticsChoice()).toBe('denied');
  });

  it.each(['cmpuishown', 'tcloaded'])('makes way when Google handles the visitor (%s)', async (eventStatus) => {
    render(CookieBanner);
    await vi.advanceTimersByTimeAsync(4000);
    expect(banner()).toBeInTheDocument();

    store('granted');
    report({ eventStatus, gdprApplies: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(banner()).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();

    openCookieSettings();
    expect(showRevocationMessage).toHaveBeenCalledOnce();
    expect(get(cookieBanner)).toBe('closed');
  });

  it('never asks when Google\'s message is there first', async () => {
    render(CookieBanner);
    report({ eventStatus: 'cmpuishown', gdprApplies: true });
    await vi.advanceTimersByTimeAsync(5000);
    expect(banner()).toBeNull();
  });
});
