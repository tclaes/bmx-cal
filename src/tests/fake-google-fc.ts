/**
 * Stand in for Google's consent message (Privacy & messaging CMP) as if it had loaded:
 * callbacks queued on `googlefc.callbackQueue` run at once. Remove it with `delete window.googlefc`.
 */
export function fakeGoogleFc(showRevocationMessage: () => void = () => {}): void {
  window.googlefc = {
    callbackQueue: { push: (entry) => Object.values(entry).forEach((fn) => fn()) },
    showRevocationMessage,
  };
}
