import type { ConsentState } from './cookie-consent';

/** AdSense publisher id; also in index.html's google-adsense-account meta tag. */
export const ADSENSE_CLIENT = 'ca-pub-4950654000854684';
export const ADSENSE_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
const GTAG_SRC = 'https://www.googletagmanager.com/gtag/js';

/** Longest wait for an idle moment after load before loading anyway. */
const IDLE_TIMEOUT_MS = 2000;

/**
 * Run `fn` once the page has loaded and the browser is idle, so third-party scripts never
 * compete with the app for the first render.
 */
export function whenPageLoaded(fn: () => void): void {
  const runWhenIdle = () => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => fn(), { timeout: IDLE_TIMEOUT_MS });
      return;
    }
    setTimeout(fn, 0);
  };

  if (document.readyState === 'complete') {
    runWhenIdle();
    return;
  }
  window.addEventListener('load', runWhenIdle, { once: true });
}

/** Add an async script once; later calls for the same src do nothing. */
export function loadScript(src: string, options: { crossOrigin?: 'anonymous' } = {}): void {
  const already = Array.from(document.scripts).some((script) => script.src === src);
  if (already) return;
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  if (options.crossOrigin) script.crossOrigin = options.crossOrigin;
  document.head.appendChild(script);
}

function gaMeasurementId(): string {
  if (import.meta.env.DEV) return '';
  return String(import.meta.env.VITE_GA_MEASUREMENT_ID ?? '');
}

function loadAds(): void {
  whenPageLoaded(() => loadScript(ADSENSE_SRC, { crossOrigin: 'anonymous' }));
}

/**
 * Load Google's scripts after the page has loaded. GA loads for everyone (Consent Mode keeps it
 * cookieless until analytics consent); AdSense only for visitors who accepted ad cookies.
 */
export function startThirdPartyScripts(consent: ConsentState, measurementId: string = gaMeasurementId()): void {
  if (measurementId) {
    whenPageLoaded(() => loadScript(`${GTAG_SRC}?id=${encodeURIComponent(measurementId)}`));
  }
  if (consent.ads === 'granted') loadAds();
}

/** Called after the visitor answers the cookie banner: accepting ads loads AdSense without a reload. */
export function onConsentChange(consent: ConsentState): void {
  if (consent.ads === 'granted') loadAds();
}
