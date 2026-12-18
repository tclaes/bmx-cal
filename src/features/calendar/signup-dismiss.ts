const KEY = 'bmx-signup-card-dismissed';

export const SIGNUP_HIDDEN_MS = 30 * 24 * 60 * 60 * 1000;

// Also kept in memory, so closing holds for this visit when storage is blocked.
let sessionClosedAt = 0;

const withinWindow = (closedAt: number, now: number) =>
  closedAt > 0 && now >= closedAt && now - closedAt < SIGNUP_HIDDEN_MS;

/** Whether the visitor closed the sign-up card on this device less than 30 days ago. */
export function isSignupDismissed(now = Date.now()): boolean {
  if (withinWindow(sessionClosedAt, now)) return true;
  // No storage while prerendering; the card is hidden then anyway (sign-in state still loading).
  if (typeof localStorage === 'undefined') return false;
  try {
    return withinWindow(Number(localStorage.getItem(KEY)), now);
  } catch (error) {
    console.warn('[signup-card] Could not read whether the card was closed; showing it.', error);
    return false;
  }
}

export function dismissSignup(now = Date.now()): void {
  sessionClosedAt = now;
  try {
    localStorage.setItem(KEY, String(now));
  } catch (error) {
    console.warn('[signup-card] Could not store that the card was closed; it is hidden for this visit only.', error);
  }
}
