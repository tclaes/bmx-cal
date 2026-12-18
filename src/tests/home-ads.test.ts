import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { get } from 'svelte/store';
import { render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';

vi.mock('@config', async (orig) => ({
  ...(await orig<typeof import('@config')>()),
  GOOGLE_ADS_BUILD: true,
  ADSENSE_SLOTS: { sidebar: '111', list: '222' },
}));

const svc = vi.hoisted(() => ({ getAll: vi.fn(), setFlag: vi.fn() }));
vi.mock('@core/services', async (orig) => ({
  ...(await orig<typeof import('@core/services')>()),
  FeatureFlagService: svc,
}));

import { allowsAds, isInstalledApp, type TcData } from '@shared/utils';
import { authStore, featureFlagsStore, homeAdSlots, homeAdsAllowed, type HomeAdsConditions } from '@core/stores';
import AdSlot from '@shared/AdSlot.svelte';
import { locale } from '../i18n';
import { fakeGoogleFc } from './fake-google-fc';

const member = { id: 'u1', email: 'rider@example.test', role: 'user' } as never;
const flag = (enabled: boolean) => [{ key: 'home_ads', enabled, updated_at: '', updated_by: null }];

describe('homeAdsAllowed', () => {
  const ok: HomeAdsConditions = {
    productionBuild: true,
    installedApp: false,
    authLoading: false,
    signedIn: false,
    adConsent: true,
    flagOn: true,
  };

  it('allows ads for a signed-out visitor in the browser who allowed ads, with the flag on', () => {
    expect(homeAdsAllowed(ok)).toBe(true);
  });

  it.each<[string, Partial<HomeAdsConditions>]>([
    ['a development build', { productionBuild: false }],
    ['the installed app', { installedApp: true }],
    ['while the sign-in state loads', { authLoading: true }],
    ['a signed-in user', { signedIn: true }],
    ['no ad consent', { adConsent: false }],
    ['the flag off', { flagOn: false }],
  ])('shows no ads for %s', (_name, change) => {
    expect(homeAdsAllowed({ ...ok, ...change })).toBe(false);
  });
});

describe('allowsAds (TCF data from the consent message)', () => {
  const answered = (consent: boolean | undefined, extra: Partial<TcData> = {}): TcData => ({
    eventStatus: 'useractioncomplete',
    gdprApplies: true,
    purpose: { consents: { 1: consent } },
    ...extra,
  });

  it('allows ads when the visitor allowed storing information on the device (purpose 1)', () => {
    expect(allowsAds(answered(true))).toBe(true);
    expect(allowsAds(answered(true, { eventStatus: 'tcloaded' }))).toBe(true);
  });

  it('allows no ads when purpose 1 is refused or missing', () => {
    expect(allowsAds(answered(false))).toBe(false);
    expect(allowsAds(answered(undefined))).toBe(false);
    expect(allowsAds({ eventStatus: 'tcloaded', gdprApplies: true })).toBe(false);
  });

  it('allows no ads while the message is still open', () => {
    expect(allowsAds(answered(true, { eventStatus: 'cmpuishown' }))).toBe(false);
  });

  it('allows ads where GDPR does not apply', () => {
    expect(allowsAds({ eventStatus: 'tcloaded', gdprApplies: false })).toBe(true);
  });
});

describe('isInstalledApp', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is true in standalone display mode', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(display-mode: standalone)' }));
    expect(isInstalledApp()).toBe(true);
  });

  it('is false in a browser tab', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    expect(isInstalledApp()).toBe(false);
  });
});

describe('homeAdSlots', () => {
  let tcfListener: ((data: TcData, ok: boolean) => void) | undefined;

  beforeEach(async () => {
    fakeGoogleFc();
    window.__tcfapi = (_cmd, _version, listener) => {
      tcfListener = listener;
    };
    authStore.setUser(null);
    svc.getAll.mockResolvedValue(flag(true));
    await featureFlagsStore.load();
  });

  afterEach(() => {
    delete window.googlefc;
    delete window.__tcfapi;
  });

  it('gives the unit ids once the visitor allows ads, and none after signing in', () => {
    const slots: Array<Record<string, string>> = [];
    const stop = homeAdSlots.subscribe((s) => slots.push(s));
    expect(slots.at(-1)).toEqual({ sidebar: '', list: '' });

    tcfListener!({ eventStatus: 'useractioncomplete', gdprApplies: true, purpose: { consents: { 1: true } } }, true);
    expect(slots.at(-1)).toEqual({ sidebar: '111', list: '222' });

    authStore.setUser(member);
    expect(slots.at(-1)).toEqual({ sidebar: '', list: '' });

    authStore.setUser(null);
    expect(slots.at(-1)).toEqual({ sidebar: '111', list: '222' });

    // Consent withdrawn from the footer link: the ads go too.
    tcfListener!({ eventStatus: 'useractioncomplete', gdprApplies: true, purpose: { consents: { 1: false } } }, true);
    expect(slots.at(-1)).toEqual({ sidebar: '', list: '' });
    stop();
  });

  it('gives no unit ids while the sign-in state is loading', () => {
    authStore.setLoading(true);
    tcfListener?.({ eventStatus: 'tcloaded', gdprApplies: false }, true);
    expect(get(homeAdSlots)).toEqual({ sidebar: '', list: '' });
    authStore.setUser(null);
    expect(get(homeAdSlots)).toEqual({ sidebar: '111', list: '222' });
  });

  it('gives no unit ids with the flag off', async () => {
    tcfListener?.({ eventStatus: 'tcloaded', gdprApplies: false }, true);
    svc.getAll.mockResolvedValue(flag(false));
    await featureFlagsStore.load();
    expect(get(homeAdSlots)).toEqual({ sidebar: '', list: '' });
  });
});

describe('AdSlot', () => {
  afterEach(() => {
    delete window.adsbygoogle;
  });

  afterEach(() => locale.setLocale('en'));

  it('is a labelled region with an ad unit, and asks AdSense to fill it', () => {
    locale.setLocale('nl');
    render(AdSlot, { position: 'list', unitId: '222' });

    const region = screen.getByRole('complementary', { name: 'Advertentie' });
    expect(region).toHaveTextContent('Advertentie');
    const ins = region.querySelector('ins.adsbygoogle')!;
    expect(ins.getAttribute('data-ad-slot')).toBe('222');
    expect(ins.getAttribute('data-ad-client')).toBe('ca-pub-4950654000854684');
    expect(window.adsbygoogle).toHaveLength(1);
  });

  it.each([
    ['below the screen', 5000, true],
    ['in view', 100, false],
  ])('when no ad comes, collapses only %s', async (_name, top, collapses) => {
    render(AdSlot, { position: 'list', unitId: '222' });
    const region = screen.getByRole('complementary', { name: 'Advertisement' });
    const ins = region.querySelector('ins')!;
    vi.spyOn(ins, 'getBoundingClientRect').mockReturnValue({ top } as DOMRect);

    ins.setAttribute('data-ad-status', 'unfilled');
    await new Promise((r) => setTimeout(r, 0));
    await tick();
    expect(region.hidden).toBe(collapses);
  });
});
