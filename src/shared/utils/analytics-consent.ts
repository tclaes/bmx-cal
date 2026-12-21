import { get, writable } from 'svelte/store';
import { googleAsksConsent, openGoogleConsent } from './google-consent';

/**
 * The visitor's own choice about Google Analytics cookies, asked in our cookie banner while
 * Google's consent message is not served (it starts only once AdSense approves the site).
 * As soon as Google's message works it takes over, and this choice is forgotten. See docs/ads.md.
 */
export type AnalyticsChoice = 'granted' | 'denied';

/** Same key and shape as the cookie banner before 1.5.0, so visitors who chose there keep their choice. */
const STORAGE_KEY = 'bmx-cookie-consent';

/** `asked`: shown by itself to a visitor without a choice. `opened`: reopened from the footer. */
export const cookieBanner = writable<'closed' | 'asked' | 'opened'>('closed');

/** The stored choice, or null when the visitor has not chosen yet. */
export function loadAnalyticsChoice(): AnalyticsChoice | null {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as {
      analytics?: unknown;
      decidedAt?: unknown;
    } | null;
    if (!stored?.decidedAt) return null;
    return stored.analytics === 'granted' ? 'granted' : 'denied';
  } catch (error) {
    // Storage blocked or the value is corrupt: ask again, as if nothing was chosen.
    console.warn('[consent] Could not read the stored cookie choice.', error);
    return null;
  }
}

/** Tell Google Analytics (Consent Mode) about the choice. Ad storage stays denied: only Google's message may allow ads. */
export function applyAnalyticsChoice(choice: AnalyticsChoice): void {
  window.gtag?.('consent', 'update', { analytics_storage: choice });
}

/** Apply the choice now and keep it for later visits. */
export function saveAnalyticsChoice(choice: AnalyticsChoice): void {
  applyAnalyticsChoice(choice);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ analytics: choice, decidedAt: new Date().toISOString() }));
  } catch (error) {
    // The choice holds for this visit; the banner asks again on the next one.
    console.warn('[consent] Could not save the cookie choice on this device.', error);
  }
}

/** Forget our own choice: from here on Google's message asks and remembers. */
export function forgetAnalyticsChoice(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('[consent] Could not remove the stored cookie choice.', error);
  }
}

/** The footer's Cookie settings: reopen Google's message where it is served, else our own banner. */
export function openCookieSettings(): void {
  if (get(googleAsksConsent)) {
    openGoogleConsent();
    return;
  }
  cookieBanner.set('opened');
}
