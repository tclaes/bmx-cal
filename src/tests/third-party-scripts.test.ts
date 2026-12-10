import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  ADSENSE_SRC,
  loadScript,
  onConsentChange,
  startThirdPartyScripts,
  whenPageLoaded,
} from '../layout/third-party-scripts';
import type { ConsentState } from '../layout/cookie-consent';

const GA_ID = 'G-TEST123';
const GTAG_SRC = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;

const consent = (ads: 'granted' | 'denied', decided = true): ConsentState => ({
  analytics: ads,
  ads,
  decidedAt: decided ? '2026-12-07T00:00:00Z' : null,
});

const scriptSrcs = () => Array.from(document.head.querySelectorAll('script')).map((s) => s.src);

let readyState: DocumentReadyState;

beforeEach(() => {
  vi.useFakeTimers();
  document.head.querySelectorAll('script').forEach((s) => s.remove());
  readyState = 'loading';
  vi.spyOn(document, 'readyState', 'get').mockImplementation(() => readyState);
});

afterEach(async () => {
  // Fire any load listener a test left waiting, so it cannot add scripts in the next test.
  window.dispatchEvent(new Event('load'));
  await vi.runAllTimersAsync();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Fire the window load event and let the idle callback run. */
async function finishLoading() {
  readyState = 'complete';
  window.dispatchEvent(new Event('load'));
  await vi.runAllTimersAsync();
}

describe('whenPageLoaded', () => {
  it('waits for the load event', async () => {
    const fn = vi.fn();
    whenPageLoaded(fn);
    await vi.runAllTimersAsync();
    expect(fn).not.toHaveBeenCalled();

    await finishLoading();
    expect(fn).toHaveBeenCalledOnce();
  });

  it('runs soon when the page has already loaded', async () => {
    readyState = 'complete';
    const fn = vi.fn();
    whenPageLoaded(fn);
    await vi.runAllTimersAsync();
    expect(fn).toHaveBeenCalledOnce();
  });

  it('waits for an idle moment where the browser supports it', async () => {
    readyState = 'complete';
    const idle = vi.fn((cb: IdleRequestCallback) => {
      cb({ didTimeout: false, timeRemaining: () => 50 });
      return 1;
    });
    vi.stubGlobal('requestIdleCallback', idle);
    const fn = vi.fn();
    whenPageLoaded(fn);
    expect(idle).toHaveBeenCalledWith(expect.any(Function), { timeout: 2000 });
    expect(fn).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});

describe('loadScript', () => {
  it('adds one async script per src', () => {
    loadScript(ADSENSE_SRC, { crossOrigin: 'anonymous' });
    loadScript(ADSENSE_SRC, { crossOrigin: 'anonymous' });
    const scripts = document.head.querySelectorAll('script');
    expect(scripts).toHaveLength(1);
    expect(scripts[0].async).toBe(true);
    expect(scripts[0].crossOrigin).toBe('anonymous');
  });
});

describe('startThirdPartyScripts', () => {
  it('loads nothing before the page has loaded', async () => {
    startThirdPartyScripts(consent('granted'), GA_ID);
    await vi.runAllTimersAsync();
    expect(scriptSrcs()).toEqual([]);
  });

  it('loads GA after load for a visitor who has not chosen, but no AdSense', async () => {
    startThirdPartyScripts(consent('denied', false), GA_ID);
    await finishLoading();
    expect(scriptSrcs()).toEqual([GTAG_SRC]);
  });

  it('does not load AdSense for a visitor who rejected', async () => {
    startThirdPartyScripts(consent('denied'), GA_ID);
    await finishLoading();
    expect(scriptSrcs()).not.toContain(ADSENSE_SRC);
  });

  it('loads AdSense after load for a visitor who accepted ads', async () => {
    startThirdPartyScripts(consent('granted'), GA_ID);
    await finishLoading();
    expect(scriptSrcs()).toEqual([GTAG_SRC, ADSENSE_SRC]);
  });

  it('loads no GA without a measurement id', async () => {
    startThirdPartyScripts(consent('denied'), '');
    await finishLoading();
    expect(scriptSrcs()).toEqual([]);
  });
});

describe('onConsentChange', () => {
  it('loads AdSense when the visitor accepts', async () => {
    readyState = 'complete';
    onConsentChange(consent('granted'));
    await vi.runAllTimersAsync();
    expect(scriptSrcs()).toEqual([ADSENSE_SRC]);
  });

  it('loads nothing when the visitor rejects', async () => {
    readyState = 'complete';
    onConsentChange(consent('denied'));
    await vi.runAllTimersAsync();
    expect(scriptSrcs()).toEqual([]);
  });
});
