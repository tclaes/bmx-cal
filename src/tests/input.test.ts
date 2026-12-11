import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Input } from '@ui';

describe('Input', () => {
  it('marks a required field with an asterisk the screen reader skips', () => {
    const { container } = render(Input, { label: 'Name', required: true });
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeRequired();
    expect(container.querySelector('.required')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows no asterisk on an optional field', () => {
    const { container } = render(Input, { label: 'Club' });
    expect(container.querySelector('.required')).toBeNull();
  });
});
