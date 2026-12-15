import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { Details } from '@ui';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

describe('Details', () => {
  it('shows the label and the content in a native details element', () => {
    const { container } = render(Details, { label: 'Question', children: text('Answer') });
    const details = container.querySelector('details')!;
    expect(details.querySelector('summary')!.textContent!.trim()).toBe('Question');
    expect(details.open).toBe(false);
    expect(details.textContent).toContain('Answer');
  });

  it('renders a custom summary instead of the label', () => {
    const { container } = render(Details, { label: 'Ignored', summary: text('Custom'), children: text('x') });
    expect(container.querySelector('summary')!.textContent!.trim()).toBe('Custom');
  });

  it('starts open when open is true and applies the variant and name', () => {
    const { container } = render(Details, { label: 'A', open: true, name: 'faq', variant: 'centered', children: text('x') });
    const details = container.querySelector('details')!;
    expect(details.open).toBe(true);
    expect(details.getAttribute('name')).toBe('faq');
    expect(details.classList.contains('centered')).toBe(true);
  });

  it('reports the open state through ontoggle', () => {
    const ontoggle = vi.fn();
    const { container } = render(Details, { label: 'A', ontoggle, children: text('x') });
    const details = container.querySelector('details')!;
    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    expect(ontoggle).toHaveBeenCalledWith(true);
  });
});
