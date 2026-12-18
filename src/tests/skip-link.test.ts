import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import SkipLink from '../layout/SkipLink.svelte';

describe('SkipLink', () => {
  it('links to the main content by default', () => {
    render(SkipLink);
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-content');
  });

  it('links to the given target with the given label', () => {
    render(SkipLink, { props: { target: 'results', label: 'Skip to results' } });
    expect(screen.getByRole('link', { name: 'Skip to results' })).toHaveAttribute('href', '#results');
  });
});
