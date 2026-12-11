import { describe, it, expect, vi } from 'vitest';
import { mount, unmount, flushSync, createRawSnippet } from 'svelte';
import Disclosure from '../libs/ui/Disclosure.svelte';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

function render(props: Record<string, unknown>) {
  const target = document.body.appendChild(document.createElement('div'));
  const component = mount(Disclosure, { target, props });
  return { target, destroy: () => { unmount(component); target.remove(); } };
}

describe('Disclosure', () => {
  it('shows the label and the content in a native details element', () => {
    const { target, destroy } = render({ label: 'Question', children: text('Answer') });
    const details = target.querySelector('details')!;
    expect(details.querySelector('summary')!.textContent!.trim()).toBe('Question');
    expect(details.open).toBe(false);
    expect(details.textContent).toContain('Answer');
    destroy();
  });

  it('renders a custom summary instead of the label', () => {
    const { target, destroy } = render({ label: 'Ignored', summary: text('Custom'), children: text('x') });
    expect(target.querySelector('summary')!.textContent!.trim()).toBe('Custom');
    destroy();
  });

  it('starts open when open is true and applies the variant and name', () => {
    const { target, destroy } = render({ label: 'A', open: true, name: 'faq', variant: 'centered', children: text('x') });
    const details = target.querySelector('details')!;
    expect(details.open).toBe(true);
    expect(details.getAttribute('name')).toBe('faq');
    expect(details.classList.contains('centered')).toBe(true);
    destroy();
  });

  it('reports the open state through ontoggle', async () => {
    const ontoggle = vi.fn();
    const { target, destroy } = render({ label: 'A', ontoggle, children: text('x') });
    const details = target.querySelector('details')!;
    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    flushSync();
    expect(ontoggle).toHaveBeenCalledWith(true);
    destroy();
  });
});
