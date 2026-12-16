/**
 * Page changes as a view transition (View Transitions API), as progressive enhancement.
 * The animation itself lives in src/styles/view-transitions.css.
 */

export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Runs `update` (the DOM change for a new page) inside a view transition when the browser
 * supports one and the user does not prefer reduced motion; otherwise runs it right away.
 * The update always runs: a transition that is skipped (a newer navigation, a hidden tab)
 * only loses its animation.
 */
export function swapPage(update: () => void | Promise<void>, animate: boolean): void {
  if (!animate || typeof document.startViewTransition !== 'function' || prefersReducedMotion()) {
    void update();
    return;
  }

  const transition = document.startViewTransition(update);
  transition.updateCallbackDone.catch((error: unknown) => {
    console.error('[router] Could not show the page.', error);
  });
  transition.ready.catch(() => {
    // ignored: a skipped transition (newer navigation, hidden tab) rejects this; the page is still swapped
  });
  transition.finished.catch(() => {
    // ignored: rejects only for a skipped transition or a failed update, which is logged above
  });
}
