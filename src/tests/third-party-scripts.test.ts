import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ADSENSE_SRC, CONSENT_SRC } from '@config';
import { loadAdSense, loadScript, startThirdPartyScripts, whenPageLoaded } from '@shared/utils';

const GA_ID = 'G-TEST123';
const GTAG_SRC = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;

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
    startThirdPartyScripts(GA_ID, true);
    await vi.runAllTimersAsync();
    expect(scriptSrcs()).toEqual([]);
  });

  it('loads GA and the consent message after load, never AdSense', async () => {
    startThirdPartyScripts(GA_ID, true);
    await finishLoading();
    expect(scriptSrcs()).toEqual([GTAG_SRC, CONSENT_SRC]);
  });

  it('loads the consent message from Google with the publisher id', () => {
    expect(CONSENT_SRC).toBe('https://fundingchoicesmessages.google.com/i/pub-4950654000854684?ers=1');
  });

  it('loads no GA without a measurement id, and no consent message outside production', async () => {
    startThirdPartyScripts('', false);
    await finishLoading();
    expect(scriptSrcs()).toEqual([]);
  });
});

describe('loadAdSense', () => {
  afterEach(() => {
    delete window.adsbygoogle;
  });

  it('loads AdSense once after load, and queues one fill request per slot', async () => {
    loadAdSense();
    loadAdSense();
    expect(scriptSrcs()).toEqual([]);
    expect(window.adsbygoogle).toHaveLength(2);

    await finishLoading();
    expect(scriptSrcs()).toEqual([ADSENSE_SRC]);
  });
});
