import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import NavLink from '../layout/NavLink.svelte';

const label = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('NavLink', () => {
  it('marks the link to the page on screen as the current page', () => {
    render(NavLink, { href: '/news', variant: 'nav', active: true, current: true, children: label('News') });
    expect(screen.getByRole('link', { name: 'News' })).toHaveAttribute('aria-current', 'page');
  });

  it('marks an active section link without calling it the current page', () => {
    render(NavLink, { href: '/', variant: 'nav', active: true, children: label('Events') });
    expect(screen.getByRole('link', { name: 'Events' })).toHaveAttribute('aria-current', 'true');
  });

  it('leaves aria-current off an inactive link', () => {
    render(NavLink, { href: '/news', variant: 'menu', children: label('News') });
    expect(screen.getByRole('link', { name: 'News' })).not.toHaveAttribute('aria-current');
  });
});
