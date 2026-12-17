import { describe, it, expect, vi } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/svelte';

vi.mock('@data', () => ({ supabase: {} }));

import Footer from '../layout/Footer.svelte';
import { footerLinks } from '@config';
import { OPEN_COOKIE_SETTINGS_EVENT } from '@shared/utils';
import { en } from '../i18n/locales/en';

describe('Footer', () => {
  it('renders one link per configured entry, in config order, with its URL', () => {
    render(Footer);
    const footer = screen.getByRole('contentinfo');
    const links = within(footer).getAllByRole('link');

    expect(links.map((a) => a.textContent?.trim())).toEqual(footerLinks.map((l) => en.footer[l.labelKey]));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(footerLinks.map((l) => l.href));
  });

  it('opens the support link in a new tab and keeps its highlighted look', () => {
    render(Footer);
    const support = screen.getByRole('link', { name: en.footer.support });
    expect(support).toHaveAttribute('target', '_blank');
    expect(support).toHaveAttribute('rel', 'noopener noreferrer');
    expect(support).toHaveClass('highlight');
  });

  it('opens internal links in place', () => {
    render(Footer);
    const about = screen.getByRole('link', { name: en.footer.about });
    expect(about).not.toHaveAttribute('target');
    expect(about).toHaveClass('footer');
  });

  it('keeps cookie settings and the version check as buttons between the page links and the support link', () => {
    const open = vi.fn();
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, open);
    render(Footer);

    const cookie = screen.getByRole('button', { name: en.footer.cookieSettings });
    const version = screen.getByRole('button', { name: /^v\d/ });
    const terms = screen.getByRole('link', { name: en.footer.terms });
    const support = screen.getByRole('link', { name: en.footer.support });

    const follows = (a: Node, b: Node) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(follows(terms, cookie)).toBe(true);
    expect(follows(cookie, version)).toBe(true);
    expect(follows(version, support)).toBe(true);

    fireEvent.click(cookie);
    expect(open).toHaveBeenCalledOnce();
    window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, open);
  });
});
