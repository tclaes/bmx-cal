import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Input } from '@ui';

describe('Input', () => {
  it('marks the label of a required field for the asterisk, without changing its text', () => {
    const { container } = render(Input, { label: 'Name', required: true });
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeRequired();
    // The asterisk is drawn by CSS, so it never becomes part of the label text.
    expect(container.querySelector('label')!.textContent).toBe('Name');
    expect(container.querySelector('label')).toHaveClass('required');
  });

  it('shows no asterisk on an optional field', () => {
    const { container } = render(Input, { label: 'Club' });
    expect(container.querySelector('label')).not.toHaveClass('required');
  });
});
