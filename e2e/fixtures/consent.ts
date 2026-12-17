import type { Page } from '@playwright/test';
import { makeEvent, makeEventType, futureDate } from './factories';

const race = makeEventType({ name: 'Race' });

/** Eight upcoming races (Race 1 is the hero) and the `home_ads` flag on. */
export const adsOnTables = {
  events: Array.from({ length: 8 }, (_, i) =>
    makeEvent({ title: `Race ${i + 1}`, date: futureDate(5 + i * 7), event_type: race, event_type_id: race.id }),
  ),
  event_types: [race],
  feature_flags: [{ key: 'home_ads', enabled: true, updated_at: '', updated_by: null }],
};

/**
 * Stand in for Google's consent message (Privacy & messaging CMP), which the fixture blocks:
 * queued callbacks run at once and the TCF API reports the given choice for purpose 1.
 * `revocations` counts how often the footer's cookie settings reopened the message.
 */
export async function fakeConsent(page: Page, ads: boolean): Promise<void> {
  await page.addInitScript((granted) => {
    const w = window as unknown as Record<string, unknown>;
    w.__revocations = 0;
    w.googlefc = {
      callbackQueue: { push: (entry: Record<string, () => void>) => Object.values(entry).forEach((fn) => fn()) },
      showRevocationMessage: () => { (w.__revocations as number)++; },
    };
    w.__tcfapi = (_cmd: string, _version: number, cb: (data: unknown, ok: boolean) => void) =>
      cb({ eventStatus: 'tcloaded', gdprApplies: true, purpose: { consents: { 1: granted } } }, true);
  }, ads);
}
