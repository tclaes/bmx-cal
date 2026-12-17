import { writable, type Readable } from 'svelte/store';

/** The part of an IAB TCF v2 TCData object the ad gate reads. */
export interface TcData {
  gdprApplies?: boolean;
  eventStatus?: string;
  purpose?: { consents?: Record<string, boolean | undefined> };
}

type TcfListener = (data: TcData, success: boolean) => void;

interface GoogleFc {
  callbackQueue?: { push: (entry: Record<string, () => void>) => unknown };
  showRevocationMessage?: () => void;
}

declare global {
  interface Window {
    googlefc?: GoogleFc;
    __tcfapi?: (command: string, version: number, listener: TcfListener) => void;
  }
}

/**
 * Whether the TCF data allow ads: the visitor answered the consent message and allowed
 * "store and/or access information on a device" (purpose 1), or GDPR does not apply to them.
 * Anything else, including a message not answered yet, counts as no consent.
 */
export function allowsAds(data: TcData): boolean {
  if (data.eventStatus !== 'tcloaded' && data.eventStatus !== 'useractioncomplete') return false;
  if (data.gdprApplies === false) return true;
  return data.purpose?.consents?.['1'] === true;
}

/** Run `fn` once Google's CMP is loaded; the queue is read by the CMP script when it arrives. */
function whenCmpReady(key: 'CONSENT_DATA_READY' | 'CONSENT_API_READY', fn: () => void): void {
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue ??= [] as Array<Record<string, () => void>>;
  window.googlefc.callbackQueue.push({ [key]: fn });
}

const consent = writable(false);
let watching = false;

function watchConsent(): void {
  whenCmpReady('CONSENT_DATA_READY', () => {
    if (typeof window.__tcfapi !== 'function') {
      console.warn('[consent] The consent message loaded without the TCF API; no ads.');
      return;
    }
    window.__tcfapi('addEventListener', 2.2, (data, success) => {
      if (success) consent.set(allowsAds(data));
    });
  });
}

/**
 * True while the visitor allows ads, as Google's CMP reports it; false until the CMP has loaded
 * and the visitor has answered, and false when the CMP never loads (blocked, or a dev build).
 * Follows later changes, such as consent withdrawn from the footer link. The CMP is asked once,
 * on the first subscription, and keeps reporting for the rest of the visit.
 */
export const adConsent: Readable<boolean> = {
  subscribe(run, invalidate) {
    if (!watching) {
      watching = true;
      watchConsent();
    }
    return consent.subscribe(run, invalidate);
  },
};

/** Open Google's consent message again, so the visitor can change their choice (footer link). */
export function openPrivacySettings(): void {
  whenCmpReady('CONSENT_API_READY', () => window.googlefc?.showRevocationMessage?.());
}
