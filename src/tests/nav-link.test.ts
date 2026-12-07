import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import NavLink from '../layout/NavLink.svelte';

const label = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('NavLink', () => {
  it('marks the active link as the current page', () => {
    render(NavLink, { href: '/news', variant: 'nav', active: true, children: label('News') });
    expect(screen.getByRole('link', { name: 'News' })).toHaveAttribute('aria-current', 'page');
  });

  it('leaves aria-current off an inactive link', () => {
    render(NavLink, { href: '/news', variant: 'menu', children: label('News') });
    expect(screen.getByRole('link', { name: 'News' })).not.toHaveAttribute('aria-current');
  });
});
