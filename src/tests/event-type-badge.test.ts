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

  it('sets no inline dot colour without a type colour', () => {
    const { container } = render(EventTypeBadge, { props: { name: 'Training', color: null } });
    const dot = container.querySelector('.dot') as HTMLElement;

    expect(screen.getByText('Training')).toBeInTheDocument();
    // jsdom does not apply component styles; the neutral fallback colour is checked in e2e/specs/a11y.spec.ts.
    expect(dot.style.getPropertyValue('--type-color')).toBe('');
  });
});
