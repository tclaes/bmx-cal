import { derived, writable, type Readable } from 'svelte/store';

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
function whenCmpReady(fn: () => void): void {
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue ??= [] as Array<Record<string, () => void>>;
  window.googlefc.callbackQueue.push({ CONSENT_API_READY: fn });
}

const latest = writable<TcData>({});
let watching = false;

function watchConsent(): void {
  // API_READY, not DATA_READY: that one waits for the visitor's answer, too late to see that
  // Google's message is on screen.
  whenCmpReady(() => {
    if (typeof window.__tcfapi !== 'function') {
      console.warn('[consent] The consent message loaded without the TCF API; no ads.');
      return;
    }
    window.__tcfapi('addEventListener', 2.2, (data, success) => {
      if (success) latest.set(data);
    });
  });
}

/**
 * What Google's CMP last reported, `{}` until it has loaded. The CMP is asked once, on the first
 * subscription in the browser, and keeps reporting for the rest of the visit.
 */
const tcData: Readable<TcData> = {
  subscribe(run, invalidate) {
    if (!watching && typeof window !== 'undefined') {
      watching = true;
      watchConsent();
    }
    return latest.subscribe(run, invalidate);
  },
};

/**
 * True while the visitor allows ads, as Google's CMP reports it; false until the CMP has loaded
 * and the visitor has answered, and false when the CMP never loads (blocked, or a dev build).
 * Follows later changes, such as consent withdrawn from the footer link.
 */
export const adConsent: Readable<boolean> = derived(tcData, allowsAds);

/**
 * Whether Google's consent message handles this visitor: it is on screen, was answered, or GDPR
 * does not apply. Without a message to show (AdSense has not approved the site) the CMP loads
 * too, but its TCF data carry no `eventStatus`.
 */
export const googleAsksConsent: Readable<boolean> = derived(tcData, (data) => Boolean(data.eventStatus));

/** Open Google's consent message again, so the visitor can change their choice. */
export function openGoogleConsent(): void {
  whenCmpReady(() => window.googlefc?.showRevocationMessage?.());
}
