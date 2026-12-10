const KEY = 'bmx-signup-card-dismissed';

export const SIGNUP_HIDDEN_MS = 30 * 24 * 60 * 60 * 1000;

/** Whether the visitor closed the sign-up card on this device less than 30 days ago. */
export function isSignupDismissed(now = Date.now()): boolean {
  try {
    const closedAt = Number(localStorage.getItem(KEY));
    return closedAt > 0 && now - closedAt < SIGNUP_HIDDEN_MS;
  } catch (error) {
    console.warn('[signup-card] Could not read whether the card was closed; showing it.', error);
    return false;
  }
}

export function dismissSignup(now = Date.now()): void {
  try {
    localStorage.setItem(KEY, String(now));
  } catch (error) {
    console.warn('[signup-card] Could not store that the card was closed; it will show again.', error);
  }
}
