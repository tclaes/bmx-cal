import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import TypeLabel from '@ui/TypeLabel.svelte';

describe('TypeLabel', () => {
  it('uses the token set of a known type', () => {
    render(TypeLabel, { props: { type: 'European Cup' } });
    const label = screen.getByText('EC').closest('.type-label');
    expect(label).toHaveClass('type-ec');
  });

  it('falls back to a neutral style for an unknown type', () => {
    render(TypeLabel, { props: { type: 'Dare2Race' } });
    const label = screen.getByText('DAR').closest('.type-label');
    expect(label).toHaveClass('type-unknown');
  });

  it('draws the plate at the default size and a smaller one on request', async () => {
    const { container, rerender } = render(TypeLabel, { props: { type: 'World Cup' } });
    expect(container.querySelector('.type-label')).toHaveClass('type-wc', 'size-md');
    expect(container.querySelector('.rim .face .code')).toHaveTextContent('WC');
    await rerender({ size: 'sm' });
    expect(container.querySelector('.type-label')).toHaveClass('size-sm');
  });

  it('steps three-letter codes down one size', () => {
    render(TypeLabel, { props: { type: '3 Nations Cup' } });
    expect(screen.getByText('3NC')).toHaveClass('code', 'long');
  });

  it('draws an admin-added type on a plate in its own colour and code', () => {
    const { container } = render(TypeLabel, {
      props: { eventType: { name: 'Club Race', short_code: 'clr', color_code: '#1A7F37', custom_color: true } }
    });
    const plate = container.querySelector('.type-label') as HTMLElement;
    expect(plate).toHaveClass('type-custom');
    expect(plate.style.getPropertyValue('--type-color')).toBe('#1A7F37');
    expect(plate).toHaveAttribute('title', 'Club Race');
    expect(container.querySelector('.rim .face .code')).toHaveTextContent('CLR');
  });

  it('does not break without a type', () => {
    const { container } = render(TypeLabel, { props: { type: null } });
    expect(container.querySelector('.type-unknown')).toBeInTheDocument();
  });
});
