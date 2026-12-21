/**
 * Page changes as a view transition (View Transitions API), as progressive enhancement.
 * The animation itself lives in src/styles/view-transitions.css.
 */

import { unlocalizedPath } from '../i18n';

/** The parts of SvelteKit's `OnNavigate` that a transition needs. */
export interface PageNavigation {
  from: { url: URL } | null;
  to: { url: URL } | null;
  complete: Promise<void>;
}

export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * For `onNavigate`: runs the page change inside a view transition when the browser supports
 * one, the visitor does not prefer reduced motion and the navigation moves to another page.
 * SvelteKit calls it once the new page's code has loaded, so the old page stays usable until
 * then. The returned promise resolves when the browser has captured the old page; SvelteKit
 * waits for it before it renders the new one. Returns nothing when there is no transition.
 */
export function transitionPage(navigation: PageNavigation): Promise<void> | undefined {
  if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) return undefined;
  if (!navigation.from || !navigation.to) return undefined;
  // The same page in another language is no other page.
  if (unlocalizedPath(navigation.from.url.pathname) === unlocalizedPath(navigation.to.url.pathname)) return undefined;

  return new Promise<void>((resolve) => {
    const transition = document.startViewTransition(async () => {
      resolve();
      await navigation.complete;
    });
    transition.updateCallbackDone.catch((error: unknown) => {
      console.error('[navigation] Could not show the page.', error);
    });
    transition.ready.catch(() => {
      // ignored: a skipped transition (newer navigation, hidden tab) rejects this; the page is still swapped
    });
    transition.finished.catch(() => {
      // ignored: rejects only for a skipped transition or a failed update, which is logged above
    });
  });
}
