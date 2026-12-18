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

  // SvelteKit follows in-app links itself (it listens for clicks on the document), so the
  // link only renders a plain <a> and never prevents the click.
  it.each([
    ['a plain click', { button: 0 }],
    ['a Cmd-click', { button: 0, metaKey: true }],
    ['a middle click', { button: 1 }],
  ])('leaves %s to the browser and SvelteKit', async (_name, init) => {
    render(Link, { href: '/about', children: label('About') });
    const notPrevented = await fireEvent.click(screen.getByRole('link', { name: 'About' }), init);
    expect(notPrevented).toBe(true);
    expect(pushState).not.toHaveBeenCalled();
  });

  it('runs onclick on every click', async () => {
    const onclick = vi.fn();
    render(Link, { href: '/privacy-policy', onclick, children: label('Privacy') });
    const link = screen.getByRole('link', { name: 'Privacy' });
    await fireEvent.click(link, { button: 0, metaKey: true });
    await fireEvent.click(link, { button: 0 });
    expect(onclick).toHaveBeenCalledTimes(2);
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
  it('renders a plain in-app link that SvelteKit follows', async () => {
    render(Button, { href: '/register', children: label('Create account') });
    const link = screen.getByRole('link', { name: 'Create account' });
    expect(link).toHaveAttribute('href', '/register');
    expect(link).not.toHaveAttribute('target');
    expect(await fireEvent.click(link, { button: 0 })).toBe(true);
  });
});
