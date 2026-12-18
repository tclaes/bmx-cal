import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { swapPage } from '../router/view-transition';

type Transition = Pick<ViewTransition, 'ready' | 'finished' | 'updateCallbackDone'>;

function mockReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce }) as unknown as typeof window.matchMedia;
}

function mockStartViewTransition(make: (update: () => unknown) => Transition) {
  const start = vi.fn((update: () => unknown) => make(update));
  Object.defineProperty(document, 'startViewTransition', { value: start, configurable: true, writable: true });
  return start;
}

const resolved = (): Transition => ({
  ready: Promise.resolve(),
  finished: Promise.resolve(),
  updateCallbackDone: Promise.resolve(),
});

describe('swapPage', () => {
  beforeEach(() => mockReducedMotion(false));

  afterEach(() => {
    delete (document as Partial<Document>).startViewTransition;
    vi.restoreAllMocks();
  });

  it('swaps directly when the browser has no view transitions', () => {
    delete (document as Partial<Document>).startViewTransition;
    const update = vi.fn();
    swapPage(update, true);
    expect(update).toHaveBeenCalledOnce();
  });

  it('runs the swap inside a view transition when supported', () => {
    const start = mockStartViewTransition((update) => {
      update();
      return resolved();
    });
    const update = vi.fn();
    swapPage(update, true);
    expect(start).toHaveBeenCalledWith(update);
    expect(update).toHaveBeenCalledOnce();
  });

  it('swaps without a transition when the user prefers reduced motion', () => {
    mockReducedMotion(true);
    const start = mockStartViewTransition(() => resolved());
    const update = vi.fn();
    swapPage(update, true);
    expect(start).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledOnce();
  });

  it('swaps without a transition when the swap should not animate', () => {
    const start = mockStartViewTransition(() => resolved());
    const update = vi.fn();
    swapPage(update, false);
    expect(start).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledOnce();
  });

  it('does not leave unhandled rejections when a transition is skipped', async () => {
    const skipped = new DOMException('Transition was skipped', 'AbortError');
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    mockStartViewTransition((update) => {
      update();
      return { ready: Promise.reject(skipped), finished: Promise.reject(skipped), updateCallbackDone: Promise.resolve() };
    });
    const update = vi.fn();
    swapPage(update, true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off('unhandledRejection', unhandled);
    expect(update).toHaveBeenCalledOnce();
    expect(unhandled).not.toHaveBeenCalled();
  });

  it('logs an error when the page update itself fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failure = new Error('boom');
    mockStartViewTransition(() => ({
      ready: Promise.reject(failure),
      finished: Promise.reject(failure),
      updateCallbackDone: Promise.reject(failure),
    }));
    swapPage(vi.fn(), true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(error).toHaveBeenCalledWith('[router] Could not show the page.', failure);
  });
});
