import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { Link, Button } from '@ui';

const label = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('Link', () => {
  let pushState: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    pushState = vi.spyOn(window.history, 'pushState');
  });

  afterEach(() => {
    pushState.mockRestore();
  });

  it('renders a real link with the href', () => {
    render(Link, { href: '/about', children: label('About') });
    const link = screen.getByRole('link', { name: 'About' });
    expect(link).toHaveAttribute('href', '/about');
    expect(link).not.toHaveAttribute('target');
    expect(link).not.toHaveAttribute('rel');
  });

  it('follows an in-app link client-side on a plain left click', async () => {
    render(Link, { href: '/about', children: label('About') });
    const link = screen.getByRole('link', { name: 'About' });
    const notPrevented = await fireEvent.click(link, { button: 0 });
    expect(notPrevented).toBe(false);
    expect(pushState).toHaveBeenCalledWith('/about', '', '/about');
  });

  it.each([
    ['Cmd', { metaKey: true }],
    ['Ctrl', { ctrlKey: true }],
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
  ])('leaves a %s-click to the browser', async (_key, modifier) => {
    render(Link, { href: '/about', children: label('About') });
    const notPrevented = await fireEvent.click(screen.getByRole('link', { name: 'About' }), { button: 0, ...modifier });
    expect(notPrevented).toBe(true);
    expect(pushState).not.toHaveBeenCalled();
  });

  it('leaves a middle click to the browser', async () => {
    render(Link, { href: '/about', children: label('About') });
    const notPrevented = await fireEvent.click(screen.getByRole('link', { name: 'About' }), { button: 1 });
    expect(notPrevented).toBe(true);
    expect(pushState).not.toHaveBeenCalled();
  });

  it('replaces the history entry for a link to the current page', async () => {
    window.history.replaceState(null, '', '/about');
    const replaceState = vi.spyOn(window.history, 'replaceState');
    render(Link, { href: '/about', children: label('About') });
    await fireEvent.click(screen.getByRole('link', { name: 'About' }), { button: 0 });
    expect(replaceState).toHaveBeenCalledWith('/about', '', '/about');
    expect(pushState).not.toHaveBeenCalled();
    replaceState.mockRestore();
  });

  it('runs onclick first, also on a modified click', async () => {
    const onclick = vi.fn();
    render(Link, { href: '/privacy-policy', onclick, children: label('Privacy') });
    const link = screen.getByRole('link', { name: 'Privacy' });
    await fireEvent.click(link, { button: 0, metaKey: true });
    expect(onclick).toHaveBeenCalledTimes(1);
    expect(pushState).not.toHaveBeenCalled();
    await fireEvent.click(link, { button: 0 });
    expect(onclick).toHaveBeenCalledTimes(2);
    expect(pushState).toHaveBeenCalledWith('/privacy-policy', '', '/privacy-policy');
  });

  it('does not navigate when onclick prevents the click', async () => {
    const onclick = (e: MouseEvent) => e.preventDefault();
    render(Link, { href: '/about', onclick, children: label('About') });
    await fireEvent.click(screen.getByRole('link', { name: 'About' }), { button: 0 });
    expect(pushState).not.toHaveBeenCalled();
  });

  it('opens an absolute URL in a new tab and does not intercept it', async () => {
    render(Link, { href: 'https://ko-fi.com/bmxcalendar', children: label('Support') });
    const link = screen.getByRole('link', { name: 'Support' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    const notPrevented = await fireEvent.click(link, { button: 0 });
    expect(notPrevented).toBe(true);
    expect(pushState).not.toHaveBeenCalled();
  });

  it('opens an in-app href in a new tab when marked external', async () => {
    render(Link, { href: '/feed.ics', external: true, children: label('Feed') });
    const link = screen.getByRole('link', { name: 'Feed' });
    expect(link).toHaveAttribute('target', '_blank');
    const notPrevented = await fireEvent.click(link, { button: 0 });
    expect(notPrevented).toBe(true);
    expect(pushState).not.toHaveBeenCalled();
  });

  it('passes through aria attributes and the class', () => {
    render(Link, { href: '/news', class: 'support', 'aria-current': 'page', 'aria-label': 'All news', children: label('News') });
    const link = screen.getByRole('link', { name: 'All news' });
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(link).toHaveClass('support');
  });
});

describe('Button with href', () => {
  it('follows an in-app href client-side and leaves modified clicks to the browser', async () => {
    window.history.replaceState(null, '', '/');
    const pushState = vi.spyOn(window.history, 'pushState');
    render(Button, { href: '/register', children: label('Create account') });
    const link = screen.getByRole('link', { name: 'Create account' });
    await fireEvent.click(link, { button: 0, ctrlKey: true });
    expect(pushState).not.toHaveBeenCalled();
    await fireEvent.click(link, { button: 0 });
    expect(pushState).toHaveBeenCalledWith('/register', '', '/register');
    pushState.mockRestore();
  });
});
