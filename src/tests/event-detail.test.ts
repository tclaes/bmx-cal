import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import type { EventWithDetails } from '@types';

const getEventById = vi.hoisted(() => vi.fn());
const getUpcomingEvents = vi.hoisted(() => vi.fn());
vi.mock('@core/services', async (orig) => {
  const actual = await orig<typeof import('@core/services')>();
  return { ...actual, EventsService: { getEventById, getUpcomingEvents, getAllEvents: vi.fn(async () => []), getEventTypes: vi.fn(async () => []), getLocations: vi.fn(async () => []) } };
});

import EventDetailPage from '../features/calendar/EventDetailPage.svelte';
import EventRoute from '../routes/events/[id]/+page.svelte';
import { page } from '$app/state';
import { eventsStore, authStore } from '@core/stores';
import { selectionService } from '@core/services';
import { supabase } from '@data';
import { locale } from '../i18n';
import { formatDate, formatLongDate } from '@shared/utils';

const ev = (id: string, o: Partial<EventWithDetails> = {}): EventWithDetails => ({
  id, title: `Race ${id}`, status: 'upcoming', date: '2099-03-15', end_date: null, location: 'Dessel',
  description: 'Fun race', start_time: '10:00:00', end_time: null, registration_url: 'https://reg.example',
  registration_deadline: '2099-03-12', registration_status: 'open', registration_opens: null, livestream_url: null,
  event_type_id: 'cv', location_id: null, team_id: 't1', related_event_type_id: null, created_at: '', updated_at: '',
  event_type: { id: 'cv', name: 'Cycling Vlaanderen', color_code: '#fff' } as any, location_details: null, ...o,
}) as EventWithDetails;

beforeEach(() => {
  locale.setLocale('nl');
  getEventById.mockReset();
  getUpcomingEvents.mockReset().mockResolvedValue([]);
  eventsStore.setEvents([]);
  authStore.setUser(null);
  page.params = {};
});

describe('EventDetailPage', () => {
  it('uses the store when the event is already loaded', async () => {
    eventsStore.setEvents([ev('1')]);
    page.params = { id: '1' };
    render(EventDetailPage);
    expect(await screen.findByRole('heading', { name: 'Race 1' })).toBeInTheDocument();
    expect(getEventById).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Inschrijven' })).toHaveAttribute('href', 'https://reg.example');
  });

  it('sets the title, description, canonical address and structured data of the race', async () => {
    eventsStore.setEvents([ev('1')]);
    page.params = { id: '1' };
    render(EventRoute, { data: { built: null } });
    await screen.findByRole('heading', { level: 1, name: 'Race 1' });
    expect(document.title).toBe(`Race 1 – ${formatLongDate('2099-03-15')} – BMX Kalender`);
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      `Race 1 is een BMX-evenement (Cycling Vlaanderen) op ${formatLongDate('2099-03-15')} in Dessel.`,
    );
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://bmxkalender.be/events/1');
    const data = JSON.parse(document.head.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(data).toMatchObject({ '@type': 'SportsEvent', name: 'Race 1', startDate: '2099-03-15T10:00:00' });
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('shows the race of the build at once and replaces it with the current one', async () => {
    let finish!: (e: EventWithDetails) => void;
    getEventById.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    page.params = { id: '1' };
    const { container } = render(EventDetailPage, { built: { race: ev('1'), upcoming: [] } });
    expect(screen.getByRole('heading', { level: 1, name: 'Race 1' })).toBeInTheDocument();
    await waitFor(() => expect(getEventById).toHaveBeenCalledWith('1'));
    expect(container.querySelector('.skeleton')).toBeNull();
    finish(ev('1', { title: 'Race moved' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Race moved' })).toBeInTheDocument();
  });

  it('keeps the race of the build when it cannot be read again', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    getEventById.mockRejectedValue(new Error('down'));
    page.params = { id: '1' };
    render(EventDetailPage, { built: { race: ev('1'), upcoming: [] } });
    await waitFor(() => expect(warn).toHaveBeenCalledWith(expect.stringContaining('[race] Could not refresh'), expect.any(Error)));
    expect(screen.getByRole('heading', { level: 1, name: 'Race 1' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    warn.mockRestore();
  });

  it('explains the type and the track, and lists the related races', async () => {
    const details = { name: 'Dessel', address: 'Sportpark 6', postal_code: '2480', city: 'Dessel', maps_url: null } as any;
    getEventById.mockResolvedValue(ev('1', { description: '', location_details: details }));
    getUpcomingEvents.mockResolvedValue([
      ev('same-track', { team_id: null, event_type_id: 'tc' }),
      ev('same-type', { team_id: null, location: 'Zolder' }),
    ]);
    page.params = { id: '1' };
    render(EventDetailPage);
    expect(await screen.findByRole('region', { name: 'Over dit type evenement' })).toHaveTextContent(/regionale federatie/);
    expect(screen.getByRole('region', { name: 'De baan' })).toHaveTextContent('Sportpark 6, 2480 Dessel');
    expect(await screen.findByRole('region', { name: 'Meer op deze baan' })).toHaveTextContent('Race same-track');
    expect(screen.getByRole('region', { name: 'Volgende van dit type' })).toHaveTextContent('Race same-type');
    // No description: the summary sentence takes its place.
    expect(screen.getByText(/^Race 1 is een BMX-evenement/)).toBeInTheDocument();
  });

  it('offers the save control only while a user is signed in', async () => {
    eventsStore.setEvents([ev('1')]);
    page.params = { id: '1' };
    const getUser = vi.spyOn(supabase.auth, 'getUser').mockResolvedValue({ data: { user: { id: 'u1' } } } as any);
    const getRemote = vi.spyOn(selectionService, 'getRemoteSelections').mockResolvedValue([]);
    try {
      render(EventDetailPage);
      expect(await screen.findByRole('heading', { name: 'Race 1' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Wedstrijd bewaren' })).not.toBeInTheDocument();

      authStore.setUser({ id: 'u1', email: 'a@b.c', role: 'user', managedTeams: [] } as any);
      expect(await screen.findByRole('button', { name: 'Wedstrijd bewaren' })).toBeInTheDocument();

      authStore.setUser(null);
      await waitFor(() => expect(screen.queryByRole('button', { name: 'Wedstrijd bewaren' })).not.toBeInTheDocument());
    } finally {
      getUser.mockRestore();
      getRemote.mockRestore();
    }
  });

  it('falls back to the service when opened directly', async () => {
    getEventById.mockResolvedValue(ev('9'));
    page.params = { id: '9' };
    render(EventDetailPage);
    expect(await screen.findByRole('heading', { name: 'Race 9' })).toBeInTheDocument();
    expect(getEventById).toHaveBeenCalledWith('9');
  });

  it('shows a translated error when the account rejects a save', async () => {
    eventsStore.setEvents([ev('1')]);
    page.params = { id: '1' };
    authStore.setUser({ id: 'u1', email: 'a@b.c', role: 'user', managedTeams: [] } as any);
    const getUser = vi.spyOn(supabase.auth, 'getUser').mockResolvedValue({ data: { user: { id: 'u1' } } } as any);
    // Signed in, the page reads the account's selection on mount: keep that off the network.
    const getRemote = vi.spyOn(selectionService, 'getRemoteSelections').mockResolvedValue([]);
    const spy = vi.spyOn(selectionService, 'addRemoteSelection').mockRejectedValueOnce(new Error('denied'));
    try {
      render(EventDetailPage);
      await fireEvent.click(await screen.findByRole('button', { name: 'Wedstrijd bewaren' }));
      expect(await screen.findByText('Je selectie bijwerken mislukt. Probeer opnieuw.')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Race 1' })).toBeInTheDocument();

      // Opening another race does not carry the message over.
      eventsStore.setEvents([ev('1'), ev('2')]);
      page.params = { id: '2' };
      expect(await screen.findByRole('heading', { name: 'Race 2' })).toBeInTheDocument();
      expect(screen.queryByText('Je selectie bijwerken mislukt. Probeer opnieuw.')).not.toBeInTheDocument();
    } finally {
      spy.mockRestore();
      getUser.mockRestore();
      getRemote.mockRestore();
    }
  });

  it('ignores a save result that arrives after another race opened', async () => {
    eventsStore.setEvents([ev('1'), ev('2')]);
    page.params = { id: '1' };
    authStore.setUser({ id: 'u1', email: 'a@b.c', role: 'user', managedTeams: [] } as any);
    const getUser = vi.spyOn(supabase.auth, 'getUser').mockResolvedValue({ data: { user: { id: 'u1' } } } as any);
    // Signed in, the page reads the account's selection on mount: keep that off the network.
    const getRemote = vi.spyOn(selectionService, 'getRemoteSelections').mockResolvedValue([]);
    let rejectSave!: (e: Error) => void;
    const spy = vi.spyOn(selectionService, 'addRemoteSelection')
      .mockImplementationOnce(() => new Promise<void>((_, reject) => { rejectSave = reject; }));
    try {
      render(EventDetailPage);
      await fireEvent.click(await screen.findByRole('button', { name: 'Wedstrijd bewaren' }));
      page.params = { id: '2' };
      expect(await screen.findByRole('heading', { name: 'Race 2' })).toBeInTheDocument();
      rejectSave(new Error('denied'));
      await new Promise(r => setTimeout(r, 0));
      expect(screen.queryByText('Je selectie bijwerken mislukt. Probeer opnieuw.')).not.toBeInTheDocument();
    } finally {
      spy.mockRestore();
      getUser.mockRestore();
      getRemote.mockRestore();
    }
  });

  it('ignores a save result from before the user signed out and back in', async () => {
    eventsStore.setEvents([ev('1')]);
    page.params = { id: '1' };
    const user = { id: 'u1', email: 'a@b.c', role: 'user', managedTeams: [] } as any;
    authStore.setUser(user);
    const getUser = vi.spyOn(supabase.auth, 'getUser').mockResolvedValue({ data: { user: { id: 'u1' } } } as any);
    const getRemote = vi.spyOn(selectionService, 'getRemoteSelections').mockResolvedValue([]);
    let rejectSave!: (e: Error) => void;
    const spy = vi.spyOn(selectionService, 'addRemoteSelection')
      .mockImplementationOnce(() => new Promise<void>((_, reject) => { rejectSave = reject; }));
    try {
      render(EventDetailPage);
      await fireEvent.click(await screen.findByRole('button', { name: 'Wedstrijd bewaren' }));
      await waitFor(() => expect(spy).toHaveBeenCalled());
      authStore.setUser(null);
      authStore.setUser({ ...user });
      rejectSave(new Error('denied'));
      await new Promise(r => setTimeout(r, 0));
      expect(screen.queryByText('Je selectie bijwerken mislukt. Probeer opnieuw.')).not.toBeInTheDocument();
    } finally {
      spy.mockRestore();
      getUser.mockRestore();
      getRemote.mockRestore();
    }
  });

  it('does not show a failure from the previous race while the next race is still loading', async () => {
    eventsStore.setEvents([ev('1')]); // race 2 is not cached: the page keeps race 1 while it loads
    page.params = { id: '1' };
    authStore.setUser({ id: 'u1', email: 'a@b.c', role: 'user', managedTeams: [] } as any);
    const getUser = vi.spyOn(supabase.auth, 'getUser').mockResolvedValue({ data: { user: { id: 'u1' } } } as any);
    const getRemote = vi.spyOn(selectionService, 'getRemoteSelections').mockResolvedValue([]);
    let rejectSave!: (e: Error) => void;
    const spy = vi.spyOn(selectionService, 'addRemoteSelection')
      .mockImplementationOnce(() => new Promise<void>((_, reject) => { rejectSave = reject; }));
    let finishLoad!: (e: EventWithDetails) => void;
    getEventById.mockImplementationOnce(() => new Promise((resolve) => { finishLoad = resolve; }));
    try {
      render(EventDetailPage);
      await fireEvent.click(await screen.findByRole('button', { name: 'Wedstrijd bewaren' }));
      page.params = { id: '2' };
      rejectSave(new Error('denied')); // race 2 is still loading
      await new Promise(r => setTimeout(r, 0));
      finishLoad(ev('2'));
      expect(await screen.findByRole('heading', { name: 'Race 2' })).toBeInTheDocument();
      expect(screen.queryByText('Je selectie bijwerken mislukt. Probeer opnieuw.')).not.toBeInTheDocument();
    } finally {
      spy.mockRestore();
      getUser.mockRestore();
      getRemote.mockRestore();
    }
  });

  it('shows a placeholder of the race card, not a spinner, while a race loads', async () => {
    let finish!: (e: EventWithDetails) => void;
    getEventById.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    page.params = { id: '1' };
    const { container } = render(EventDetailPage);
    await waitFor(() => expect(container.querySelector('.card[aria-busy="true"] .skeleton')).not.toBeNull());
    expect(screen.getByRole('status')).toHaveTextContent('Laden...');
    expect(screen.getByRole('link', { name: /Terug naar de kalender/ })).toBeInTheDocument();
    finish(ev('1'));
    expect(await screen.findByRole('heading', { name: 'Race 1' })).toBeInTheDocument();
    expect(container.querySelector('.skeleton')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('shows the requested race when an earlier race finishes loading last', async () => {
    let finishFirst!: (e: EventWithDetails) => void;
    getEventById
      .mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve; }))
      .mockResolvedValueOnce(ev('2'));
    page.params = { id: '1' };
    render(EventDetailPage);
    page.params = { id: '2' };
    expect(await screen.findByRole('heading', { name: 'Race 2' })).toBeInTheDocument();
    finishFirst(ev('1'));
    await new Promise(r => setTimeout(r, 0));
    expect(screen.getByRole('heading', { name: 'Race 2' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Race 1' })).not.toBeInTheDocument();
  });

  it('keeps the latest request for a race when an older request for the same race fails last (A, B, A)', async () => {
    let rejectOlderA!: (e: Error) => void;
    getEventById
      .mockImplementationOnce(() => new Promise((_, reject) => { rejectOlderA = reject; })) // A, slow
      .mockImplementationOnce(() => new Promise(() => {})) // B, never answers
      .mockResolvedValueOnce(ev('1')); // A again, fast
    page.params = { id: '1' };
    render(EventDetailPage);
    await waitFor(() => expect(getEventById).toHaveBeenCalledTimes(1));
    page.params = { id: '2' };
    await waitFor(() => expect(getEventById).toHaveBeenCalledTimes(2));
    page.params = { id: '1' };
    await waitFor(() => expect(getEventById).toHaveBeenCalledTimes(3));
    expect(await screen.findByRole('heading', { name: 'Race 1' })).toBeInTheDocument();
    rejectOlderA(new Error('network down')); // the older request for the same race fails last
    await new Promise(r => setTimeout(r, 0));
    expect(screen.getByRole('heading', { name: 'Race 1' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows not found with a link back', async () => {
    getEventById.mockResolvedValue(null);
    page.params = { id: 'nope' };
    render(EventDetailPage);
    expect(await screen.findByText('Wedstrijd niet gevonden')).toBeInTheDocument();
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    expect(screen.getAllByRole('link', { name: /Terug naar de kalender/ }).length).toBeGreaterThan(0);
  });

  it('shows no register button when registration is closed', async () => {
    eventsStore.setEvents([ev('1', { registration_deadline: '2000-01-01' })]);
    page.params = { id: '1' };
    render(EventDetailPage);
    await screen.findByRole('heading', { name: 'Race 1' });
    expect(screen.queryByRole('link', { name: 'Inschrijven' })).not.toBeInTheDocument();
  });

  it('shows the edit action only to permitted users', async () => {
    eventsStore.setEvents([ev('1')]);
    page.params = { id: '1' };
    const { unmount } = render(EventDetailPage);
    await screen.findByRole('heading', { name: 'Race 1' });
    expect(screen.queryByRole('button', { name: 'Evenement bewerken' })).not.toBeInTheDocument();
    unmount();

    authStore.setUser({ id: 'u', email: 'a@b.c', role: 'admin', managedTeams: [] } as any);
    render(EventDetailPage);
    expect(await screen.findByRole('button', { name: 'Evenement bewerken' })).toBeInTheDocument();
  });

  it('shows the type, date range, time range, map link and description', async () => {
    eventsStore.setEvents([
      ev('1', {
        end_date: '2099-03-16',
        start_time: '09:30:00',
        end_time: '17:00:00',
        location_details: { maps_url: 'https://maps.example/dessel' } as any,
      }),
    ]);
    page.params = { id: '1' };
    const { container } = render(EventDetailPage);
    await screen.findByRole('heading', { level: 1, name: 'Race 1' });

    expect(screen.getByText('Cycling Vlaanderen')).toBeInTheDocument();
    const facts = Object.fromEntries(
      Array.from(container.querySelectorAll('dl > dt')).map((dt) => [
        dt.textContent?.trim(),
        dt.nextElementSibling?.textContent?.trim(),
      ]),
    );
    // Built with the page's own formatters: the shown day follows the local timezone.
    expect(facts['Datum']).toBe(
      `${formatDate('2099-03-15', { day: 'numeric', month: 'short' })} – ${formatLongDate('2099-03-16')}`,
    );
    expect(facts['Datum']).toMatch(/2099$/);
    expect(facts['Uur']).toBe('09:30 – 17:00');
    expect(facts['Locatie']).toBeTruthy();
    const map = screen.getByRole('link', { name: facts['Locatie'] as string });
    expect(map).toHaveAttribute('href', 'https://maps.example/dessel');
    expect(map).toHaveAttribute('target', '_blank');
    expect(screen.getByText('Fun race')).toBeInTheDocument();
  });

  it('links the location to a map search when the location has no map URL', async () => {
    eventsStore.setEvents([ev('1', { end_time: null })]);
    page.params = { id: '1' };
    render(EventDetailPage);
    await screen.findByRole('heading', { level: 1, name: 'Race 1' });
    const map = screen.getByTitle('Bekijken op Google Maps');
    expect(map.getAttribute('href')).toBe('https://www.google.com/maps/search/?api=1&query=Dessel');
    expect(screen.getByText('10:00')).toBeInTheDocument();
  });

  it('shows the registration heading, opening date and deadline', async () => {
    eventsStore.setEvents([ev('1', { registration_opens: '2099-03-01' })]);
    page.params = { id: '1' };
    render(EventDetailPage);
    expect(await screen.findByRole('heading', { level: 2, name: 'Inschrijving' })).toBeInTheDocument();
    expect(screen.getByText(/^Inschrijving opent: .*2099/)).toBeInTheDocument();
    expect(screen.getByText(/^Inschrijvingsdeadline: .*2099/)).toBeInTheDocument();
  });

  it('shows the ongoing badge and livestream link only while the race is ongoing', async () => {
    // A race from yesterday to tomorrow is ongoing in every timezone the tests run in.
    const day = (offset: number) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    };
    eventsStore.setEvents([
      ev('live', { date: day(-1), end_date: day(1), livestream_url: 'https://live.example' }),
      ev('later', { livestream_url: 'https://live.example' }),
    ]);
    page.params = { id: 'live' };
    const { unmount } = render(EventDetailPage);
    await screen.findByRole('heading', { level: 1, name: 'Race live' });
    expect(screen.getByText('Bezig')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Livestream bekijken' })).toHaveAttribute('href', 'https://live.example');
    unmount();

    page.params = { id: 'later' };
    render(EventDetailPage);
    await screen.findByRole('heading', { level: 1, name: 'Race later' });
    expect(screen.queryByText('Bezig')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Livestream bekijken' })).not.toBeInTheDocument();
  });
});
