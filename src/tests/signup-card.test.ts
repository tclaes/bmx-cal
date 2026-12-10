import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';

const navigate = vi.hoisted(() => vi.fn());
vi.mock('@core/services', async (orig) => ({
  ...(await orig<typeof import('@core/services')>()),
  EventsService: { getAllEvents: vi.fn(async () => []), getEventTypes: vi.fn(async () => []), getLocations: vi.fn(async () => []) },
}));
vi.mock('../router', async (orig) => ({ ...(await orig<typeof import('../router')>()), navigate }));

import AccountCTA from '../features/calendar/AccountCTA.svelte';
import CalendarView from '../features/calendar/CalendarView.svelte';
import EventFilters from '../features/calendar/EventFilters.svelte';
import EventList from '../features/calendar/EventList.svelte';
import { isSignupDismissed, dismissSignup, SIGNUP_HIDDEN_MS } from '../features/calendar/signup-dismiss';
import { authStore, filtersStore } from '@core/stores';
import { locale } from '../i18n';

const member = { id: 'u1', email: 'rider@example.test', role: 'user' } as any;

beforeEach(() => {
  localStorage.clear();
  locale.setLocale('en');
  filtersStore.reset();
  authStore.setUser(null);
  navigate.mockClear();
});

afterEach(() => vi.restoreAllMocks());

describe('AccountCTA', () => {
  it('offers creating an account and signing in, without a close button by default', async () => {
    render(AccountCTA);

    await fireEvent.click(screen.getByRole('button', { name: 'Create free account' }));
    await fireEvent.click(screen.getByRole('link', { name: 'Sign in' }));

    expect(navigate.mock.calls).toEqual([['/register'], ['/login']]);
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('closes when it gets a close handler', async () => {
    const onclose = vi.fn();
    render(AccountCTA, { props: { onclose } });

    await fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onclose).toHaveBeenCalledOnce();
  });
});

describe('sign-up card on the calendar', () => {
  const card = () => screen.queryByRole('complementary', { name: 'Your personal BMX calendar' });

  it('is not shown while the sign-in state is loading, nor to members', async () => {
    authStore.setLoading(true);
    render(CalendarView);
    expect(card()).toBeNull();

    authStore.setUser(member);
    await tick();
    expect(card()).toBeNull();
  });
});

describe('closing the card', () => {
  const now = 1_700_000_000_000;

  // Before any dismissal: closing is also remembered in memory.
  it('ignores a time in the future', () => {
    localStorage.setItem('bmx-signup-card-dismissed', String(now + 1000));

    expect(isSignupDismissed(now)).toBe(false);
  });

  it('stays closed within 30 days and returns after', () => {
    expect(isSignupDismissed(now)).toBe(false);
    dismissSignup(now);

    expect(isSignupDismissed(now + SIGNUP_HIDDEN_MS - 1)).toBe(true);
    expect(isSignupDismissed(now + SIGNUP_HIDDEN_MS)).toBe(false);
  });

  it('keeps working when storage is blocked', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });

    expect(() => dismissSignup(now)).not.toThrow();
    expect(isSignupDismissed(now)).toBe(true);
  });
});

describe('closing the card in the list', () => {
  it('removes it, keeps focus in the list and stays closed on the next render', async () => {
    const first = render(EventList);
    await fireEvent.click(await screen.findByRole('button', { name: 'Close' }));
    await tick();

    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    expect(document.activeElement).toBe(first.container.querySelector('.event-list'));
    first.unmount();

    render(EventList);
    await screen.findByText('No events found');
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });
});

describe('secondary filters', () => {
  const secondary = () => document.getElementById('secondary-filters')!;
  const more = () => screen.queryByRole('button', { name: 'More filters' });

  it('are tucked away for signed-out visitors until asked for', async () => {
    render(EventFilters);
    expect(secondary().classList).toContain('tucked');

    await fireEvent.click(more()!);

    expect(secondary().classList).not.toContain('tucked');
  });

  it('are not tucked away while the sign-in state is loading', () => {
    authStore.setLoading(true);
    render(EventFilters);

    expect(secondary().classList).not.toContain('tucked');
    expect(more()).toBeNull();
  });

  it('are shown when one is active', async () => {
    filtersStore.setDateRange('2099-01-01', null);
    render(EventFilters);
    await tick();

    expect(secondary().classList).not.toContain('tucked');
    expect(more()).toBeNull();
  });

  it('are all shown to members, also right after signing in', async () => {
    render(EventFilters);

    authStore.setUser(member);
    await tick();

    expect(secondary().classList).not.toContain('tucked');
    expect(more()).toBeNull();
  });
});
