import { ADSENSE_SRC, CONSENT_SRC, GOOGLE_ADS_BUILD, GTAG_SRC } from '@config';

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

/** The Google Analytics id, or '' where analytics is off (development, or a build without the id). */
export function gaMeasurementId(): string {
  if (import.meta.env.DEV) return '';
  return String(import.meta.env.VITE_GA_MEASUREMENT_ID ?? '');
}

/**
 * Load Google's scripts after the page has loaded, for every visitor: GA (Consent Mode keeps it
 * cookieless until analytics consent) and the consent message (Privacy & messaging CMP).
 * AdSense is not loaded here: only an ad slot loads it (`loadAdSense`).
 */
export function startThirdPartyScripts(
  measurementId: string = gaMeasurementId(),
  consentMessage: boolean = GOOGLE_ADS_BUILD,
): void {
  if (measurementId) {
    whenPageLoaded(() => loadScript(`${GTAG_SRC}?id=${encodeURIComponent(measurementId)}`));
  }
  if (consentMessage) whenPageLoaded(() => loadScript(CONSENT_SRC));
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Load AdSense (once, after the page has loaded) and ask it to fill one `<ins class="adsbygoogle">`.
 * The request is queued, so it works before the script has arrived.
 */
export function loadAdSense(): void {
  whenPageLoaded(() => loadScript(ADSENSE_SRC, { crossOrigin: 'anonymous' }));
  (window.adsbygoogle = window.adsbygoogle || []).push({});
}
