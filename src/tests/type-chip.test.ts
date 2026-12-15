import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import TypeChip from '@ui/TypeChip.svelte';

describe('TypeChip', () => {
  it('shows only the type plate for a known type', () => {
    const { container } = render(TypeChip, { props: { type: 'European Cup' } });
    expect(screen.getByRole('button', { name: 'European Cup' })).toHaveAttribute('aria-pressed', 'false');
    expect(container.querySelector('.type-label.type-ec.size-sm')).not.toBeNull();
    expect(container.querySelector('.text')).toBeNull();
    expect(container.querySelector('.dot')).toBeNull();
    // The plate carries the full name, so screen readers hear "European Cup", not "EC".
    expect(screen.getByRole('img', { name: 'European Cup' })).toHaveTextContent('EC');
    // One tooltip: the chip's, not a second one on the plate inside it.
    expect(container.querySelectorAll('[title="European Cup"]')).toHaveLength(1);
  });

  it('shows the neutral plate, hidden from assistive technology, and the full name for other types', () => {
    const { container } = render(TypeChip, { props: { type: 'Training' } });
    expect(screen.getByRole('button', { name: 'Training' })).toBeInTheDocument();
    const plate = container.querySelector('.type-label.type-unknown');
    expect(plate).not.toBeNull();
    expect(plate?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('shows only the plate for an admin-added type with its own colour', () => {
    const { getByRole, container } = render(TypeChip, {
      props: { eventType: { name: 'Club Race', short_code: 'CLR', color_code: '#1A7F37', custom_color: true } }
    });
    expect(getByRole('button', { name: 'Club Race' })).toHaveAttribute('title', 'Club Race');
    expect(container.querySelector('.type-label.type-custom.size-sm')).not.toBeNull();
    expect(container.querySelector('.text')).toBeNull();
  });

  it('maps states to aria-pressed and shows the count', async () => {
    const { rerender } = render(TypeChip, { props: { type: 'Cycling Vlaanderen', count: 7, state: 'on' } });
    expect(screen.getByRole('button', { name: 'Cycling Vlaanderen 7' })).toHaveAttribute('aria-pressed', 'true');
    await rerender({ state: 'partial' });
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'mixed');
  });

  it('renders a plain label chip without a plate and forwards clicks', async () => {
    let clicks = 0;
    const { container } = render(TypeChip, { props: { label: 'ALLE', state: 'on', onclick: () => clicks++ } });
    expect(container.querySelector('.type-label')).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'ALLE' }));
    expect(clicks).toBe(1);
  });
});
