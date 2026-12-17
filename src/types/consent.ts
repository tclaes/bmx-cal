export type ConsentStatus = 'granted' | 'denied';

/** The visitor's cookie choice; `decidedAt` is null until they answer the banner. */
export interface ConsentState {
  analytics: ConsentStatus;
  ads: ConsentStatus;
  decidedAt: string | null;
}
