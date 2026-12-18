import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/svelte';
import MobileMenu from '../layout/MobileMenu.svelte';
import { navItems } from '@config';
import { visibleLinks } from '@shared/utils';

function setup(overrides: Record<string, unknown> = {}) {
  const onnavigate = vi.fn();
  const onsignout = vi.fn();
  const result = render(MobileMenu, {
    open: true,
    id: 'mobile-menu',
    items: visibleLinks(navItems, null, new Set()),
    route: '/news',
    signedIn: false,
    onnavigate,
    onsignout,
    ...overrides,
  });
  const menu = () => result.container.querySelector('#mobile-menu');
  return { ...result, onnavigate, onsignout, menu };
}

function setWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  window.dispatchEvent(new Event('resize'));
}

describe('MobileMenu', () => {
  it('renders nothing while closed', () => {
    const { menu } = setup({ open: false });
    expect(menu()).toBeNull();
  });

  it('renders the page links under the given id and marks the current page', () => {
    const { menu } = setup();
    const list = within(menu() as HTMLElement);
    const names = list.getAllByRole('link').map((link) => link.textContent?.trim());
    expect(names).toEqual(['Events', 'Create my calendar', 'News', 'Sign in']);
    expect(list.getByRole('link', { name: 'News' })).toHaveAttribute('aria-current', 'page');
    expect(list.getByRole('link', { name: 'Events' })).not.toHaveAttribute('aria-current');
  });

  it('leaves the language switcher to the header bar', () => {
    setup();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('offers sign out instead of sign in when signed in', () => {
    setup({ signedIn: true });
    expect(screen.getByRole('link', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
  });

  it('closes and hands the path to the parent when a link is followed', async () => {
    const { onnavigate, menu } = setup();
    await fireEvent.click(screen.getByRole('link', { name: 'Create my calendar' }));
    expect(onnavigate).toHaveBeenCalledWith(expect.any(MouseEvent), '/my-events');
    expect(menu()).toBeNull();
  });

  it.each(['ctrlKey', 'metaKey', 'shiftKey', 'altKey'])('stays open on a %s click, which the browser handles', async (key) => {
    const { onnavigate, menu } = setup();
    await fireEvent.click(screen.getByRole('link', { name: 'News' }), { [key]: true });
    expect(onnavigate).toHaveBeenCalledWith(expect.any(MouseEvent), '/news');
    expect(menu()).not.toBeNull();
  });

  it('closes and hands sign out to the parent', async () => {
    const { onsignout, menu } = setup({ signedIn: true });
    await fireEvent.click(screen.getByRole('link', { name: 'Sign out' }));
    expect(onsignout).toHaveBeenCalledOnce();
    expect(menu()).toBeNull();
  });

  it('closes on Escape', async () => {
    const { menu } = setup();
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(menu()).toBeNull();
  });

  it('ignores other keys', async () => {
    const { menu } = setup();
    await fireEvent.keyDown(window, { key: 'Enter' });
    expect(menu()).not.toBeNull();
  });

  it('closes when the viewport widens to the desktop layout, not before', async () => {
    const original = window.innerWidth;
    try {
      const { menu } = setup();
      setWidth(1023);
      await Promise.resolve();
      expect(menu()).not.toBeNull();

      setWidth(1024);
      await vi.waitFor(() => expect(menu()).toBeNull());
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: original });
    }
  });
});
