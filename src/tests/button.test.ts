import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { Button } from '@ui';

const label = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('Button', () => {
  it('renders a button without aria-pressed by default', () => {
    render(Button, { children: label('Go') });
    const button = screen.getByRole('button', { name: 'Go' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).not.toHaveAttribute('aria-pressed');
  });

  it('exposes the toggle state through aria-pressed', () => {
    render(Button, { pressed: true, children: label('Save') });
    expect(screen.getByRole('button', { name: 'Save', pressed: true })).toBeInTheDocument();
  });

  it('renders a link with href, opening external links in a new tab', () => {
    render(Button, { href: 'https://live.example', external: true, children: label('Watch') });
    const link = screen.getByRole('link', { name: 'Watch' });
    expect(link).toHaveAttribute('href', 'https://live.example');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('keeps an internal link in the same tab', () => {
    render(Button, { href: '/faq', children: label('FAQ') });
    const link = screen.getByRole('link', { name: 'FAQ' });
    expect(link).not.toHaveAttribute('target');
    expect(link).not.toHaveAttribute('rel');
  });

  it('renders an inert link when disabled', async () => {
    const onclick = vi.fn();
    render(Button, { href: '/faq', disabled: true, onclick, children: label('FAQ') });
    const link = screen.getByRole('link', { name: 'FAQ' });
    expect(link).not.toHaveAttribute('href');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    await fireEvent.click(link);
    expect(onclick).not.toHaveBeenCalled();
  });
});
