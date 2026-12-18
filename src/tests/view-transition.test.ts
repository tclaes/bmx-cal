import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { transitionPage, type PageNavigation } from '../layout/view-transition';

type Transition = Pick<ViewTransition, 'ready' | 'finished' | 'updateCallbackDone'>;

function mockReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce }) as unknown as typeof window.matchMedia;
}

function mockStartViewTransition(make: (update: () => Promise<void>) => Transition) {
  const start = vi.fn((update: () => Promise<void>) => make(update));
  Object.defineProperty(document, 'startViewTransition', { value: start, configurable: true, writable: true });
  return start;
}

const resolved = (): Transition => ({
  ready: Promise.resolve(),
  finished: Promise.resolve(),
  updateCallbackDone: Promise.resolve(),
});

const nav = (from: string | null, to: string, complete = Promise.resolve()): PageNavigation => ({
  from: from === null ? null : { url: new URL(from, 'https://bmxkalender.be') },
  to: { url: new URL(to, 'https://bmxkalender.be') },
  complete,
});

describe('transitionPage', () => {
  beforeEach(() => mockReducedMotion(false));

  afterEach(() => {
    delete (document as Partial<Document>).startViewTransition;
    vi.restoreAllMocks();
  });

  it('does nothing when the browser has no view transitions', () => {
    delete (document as Partial<Document>).startViewTransition;
    expect(transitionPage(nav('/', '/news'))).toBeUndefined();
  });

  it('does nothing when the user prefers reduced motion', () => {
    mockReducedMotion(true);
    const start = mockStartViewTransition(() => resolved());
    expect(transitionPage(nav('/', '/news'))).toBeUndefined();
    expect(start).not.toHaveBeenCalled();
  });

  it('does not animate a navigation within the same page', () => {
    const start = mockStartViewTransition(() => resolved());
    expect(transitionPage(nav('/news', '/news?page=2'))).toBeUndefined();
    expect(start).not.toHaveBeenCalled();
  });

  it('resolves once the old page is captured and keeps the transition open until the page is shown', async () => {
    let finishNavigation!: () => void;
    const complete = new Promise<void>((resolve) => (finishNavigation = resolve));
    let updateDone: Promise<void> | undefined;
    mockStartViewTransition((update) => {
      updateDone = update();
      return resolved();
    });

    await transitionPage(nav('/', '/news', complete));
    let settled = false;
    void updateDone!.then(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);
    finishNavigation();
    await updateDone;
    expect(settled).toBe(true);
  });

  it('logs a failed page change and ignores a skipped transition', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failure = new Error('navigation failed');
    mockStartViewTransition((update) => {
      void update();
      return {
        updateCallbackDone: Promise.reject(failure),
        ready: Promise.reject(new DOMException('Skipped', 'AbortError')),
        finished: Promise.reject(new DOMException('Skipped', 'AbortError')),
      };
    });
    await transitionPage(nav('/', '/news'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(error).toHaveBeenCalledWith('[navigation] Could not show the page.', failure);
  });
});
