import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Input } from '@ui';

describe('Input', () => {
  it('marks the label of a required field for the asterisk, without changing its text', () => {
    const { container } = render(Input, { label: 'Name', required: true });
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeRequired();
    expect(container.querySelector('label')).toHaveClass('required');
  });

  it('shows no asterisk on an optional field', () => {
    const { container } = render(Input, { label: 'Club' });
    expect(container.querySelector('label')).not.toHaveClass('required');
  });
});
