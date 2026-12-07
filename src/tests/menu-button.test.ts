import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import MenuButton from '../libs/ui/MenuButton.svelte';

const props = { controls: 'mobile-menu', label: 'Toggle menu' };

describe('MenuButton', () => {
  it('is a named, non-submitting button that names the menu it controls', () => {
    render(MenuButton, props);
    const button = screen.getByRole('button', { name: 'Toggle menu' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-controls', 'mobile-menu');
  });

  it('reports a closed menu by default', () => {
    render(MenuButton, props);
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  });

  it('toggles open and reports each change to the parent', async () => {
    const ontoggle = vi.fn();
    render(MenuButton, { ...props, ontoggle });
    const button = screen.getByRole('button');

    await fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(ontoggle).toHaveBeenLastCalledWith(true);

    await fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(ontoggle).toHaveBeenLastCalledWith(false);
  });

  it('follows the open prop when the parent closes the menu', async () => {
    const { rerender } = render(MenuButton, { ...props, open: true });
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');

    await rerender({ open: false });
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  });
});
