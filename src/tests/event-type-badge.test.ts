import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import EventTypeBadge from '@ui/EventTypeBadge.svelte';

describe('EventTypeBadge', () => {
  it('shows the name and puts the type colour on the dot only', () => {
    const { container } = render(EventTypeBadge, { props: { name: 'Team Training', color: '#FFD700' } });
    const badge = screen.getByText('Team Training');
    const dot = container.querySelector('.dot') as HTMLElement;

    expect(dot.style.getPropertyValue('--type-color')).toBe('#FFD700');
    expect(dot).toHaveAttribute('aria-hidden', 'true');
    expect(badge.getAttribute('style')).toBeNull();
  });

  it('falls back to a neutral dot without a colour', () => {
    const { container } = render(EventTypeBadge, { props: { name: 'Training', color: null } });
    const dot = container.querySelector('.dot') as HTMLElement;

    expect(screen.getByText('Training')).toBeInTheDocument();
    // No inline colour, so the stylesheet's neutral --type-color applies.
    expect(dot.style.getPropertyValue('--type-color')).toBe('');
  });
});
