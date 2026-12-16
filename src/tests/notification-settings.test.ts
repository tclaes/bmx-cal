import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';

const push = vi.hoisted(() => ({
  isSupported: vi.fn(() => true),
  isSubscribed: vi.fn(async () => false),
  subscribe: vi.fn(async () => {}),
  unsubscribe: vi.fn(async () => {}),
}));
const flagsSvc = vi.hoisted(() => ({ getAll: vi.fn(async () => [] as any[]), setFlag: vi.fn() }));

vi.mock('@core/services', async (orig) => {
  const actual = await orig<typeof import('@core/services')>();
  return { ...actual, PushService: push, FeatureFlagService: flagsSvc };
});

import NotificationSettings from '../features/profile/NotificationSettings.svelte';
import { authStore, featureFlagsStore } from '@core/stores';
import { locale } from '../i18n';
import { supabase } from '@data';

const flag = (enabled: boolean) => ({ key: 'notifications', enabled, updated_at: '', updated_by: null });
const signIn = () => authStore.setUser({ id: 'u1', email: 'a@b.c', role: 'user', managedTeams: [] } as any);

beforeEach(() => {
  locale.setLocale('nl');
  push.isSupported.mockClear();
  push.isSubscribed.mockReset().mockResolvedValue(false);
  push.subscribe.mockClear();
  push.unsubscribe.mockClear();
  authStore.setUser(null);
});

describe('NotificationSettings flag', () => {
  it('shows nothing and makes no push call while the flag is off', async () => {
    flagsSvc.getAll.mockResolvedValue([flag(false)]);
    await featureFlagsStore.load();
    signIn();
    render(NotificationSettings);
    expect(screen.queryByText('Deadline meldingen')).not.toBeInTheDocument();
    expect(push.isSupported).not.toHaveBeenCalled();
    expect(push.isSubscribed).not.toHaveBeenCalled();
  });

  it('shows the settings and checks push once the flag is on and the user is signed in', async () => {
    flagsSvc.getAll.mockResolvedValue([flag(true)]);
    await featureFlagsStore.load();
    signIn();
    render(NotificationSettings);
    expect(await screen.findByText('Deadline meldingen')).toBeInTheDocument();
    expect(push.isSupported).toHaveBeenCalledTimes(1);
    expect(push.isSubscribed).toHaveBeenCalledTimes(1);
  });

  it('never shows the settings to signed-out visitors, even with the flag on', async () => {
    flagsSvc.getAll.mockResolvedValue([flag(true)]);
    await featureFlagsStore.load();
    render(NotificationSettings);
    expect(screen.queryByText('Deadline meldingen')).not.toBeInTheDocument();
    expect(push.isSupported).not.toHaveBeenCalled();
  });

  it('stays hidden when the flags cannot be read', async () => {
    flagsSvc.getAll.mockRejectedValue(new Error('network'));
    await featureFlagsStore.load();
    signIn();
    render(NotificationSettings);
    expect(screen.queryByText('Deadline meldingen')).not.toBeInTheDocument();
  });
});

describe('NotificationSettings enable and disable', () => {
  beforeEach(async () => {
    flagsSvc.getAll.mockResolvedValue([flag(true)]);
    await featureFlagsStore.load();
    signIn();
  });

  it('turns push on through PushService', async () => {
    render(NotificationSettings);
    const enable = await screen.findByRole('button', { name: 'Meldingen inschakelen' });
    push.isSubscribed.mockResolvedValue(true);
    await fireEvent.click(enable);
    expect(push.subscribe).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Meldingen uitschakelen' })).toBeInTheDocument();
  });

  it('keeps push off when the permission prompt is declined', async () => {
    // subscribe() resolves (null) without throwing when permission is not granted.
    render(NotificationSettings);
    await fireEvent.click(await screen.findByRole('button', { name: 'Meldingen inschakelen' }));
    expect(push.subscribe).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Meldingen inschakelen' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Meldingen uitschakelen' })).not.toBeInTheDocument();
  });

  it('turns push off through PushService', async () => {
    push.isSubscribed.mockResolvedValue(true);
    render(NotificationSettings);
    await fireEvent.click(await screen.findByRole('button', { name: 'Meldingen uitschakelen' }));
    expect(push.unsubscribe).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Meldingen inschakelen' })).toBeInTheDocument();
  });
});

describe('NotificationSettings test notification', () => {
  afterEach(() => vi.restoreAllMocks());

  // supabase.functions is a getter that builds a new client on each read, so stub the getter.
  const stubInvoke = (result: unknown) => {
    const invoke = vi.fn(async () => result);
    vi.spyOn(supabase, 'functions', 'get').mockReturnValue({ invoke } as any);
    return invoke;
  };

  async function renderSubscribed() {
    flagsSvc.getAll.mockResolvedValue([flag(true)]);
    await featureFlagsStore.load();
    authStore.setUser({ id: 'u1', email: 'a@b.c', role: 'admin', managedTeams: [] } as any);
    push.isSubscribed.mockResolvedValue(true);
    render(NotificationSettings);
    return screen.findByRole('button', { name: 'Testmelding verzenden' });
  }

  it('calls the edge function with the same test payload and shows how many devices got it', async () => {
    const invoke = stubInvoke({ data: { sent: 2, failed: 0 }, error: null });
    await fireEvent.click(await renderSubscribed());
    expect(await screen.findByRole('status')).toHaveTextContent('verzonden naar 2 toestel(len), mislukt bij 0');
    expect(invoke).toHaveBeenCalledWith('send-push-notifications', { body: { test: true } });
  });

  it('flags a test where every device failed, although the function answered 200', async () => {
    stubInvoke({ data: { sent: 0, failed: 1 }, error: null });
    await fireEvent.click(await renderSubscribed());
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('mislukt bij 1');
    expect(status).toHaveClass('failed');
  });

  it('says no device is linked when nothing was sent', async () => {
    stubInvoke({ data: { sent: 0, failed: 0 }, error: null });
    await fireEvent.click(await renderSubscribed());
    expect(await screen.findByRole('status')).toHaveTextContent('geen toestel gekoppeld');
  });

  it('says the test could not be sent when the request fails', async () => {
    stubInvoke({ data: null, error: new Error('boom') });
    await fireEvent.click(await renderSubscribed());
    expect(await screen.findByRole('status')).toHaveTextContent('kon niet worden verzonden');
  });
});
