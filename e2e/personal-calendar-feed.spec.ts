import { test, expect } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getStackEnv } from '../scripts/test-env/stack';
import { TEST_PASSWORD, TEST_TEAM_ID } from '../scripts/test-env/users';

// Database rules of the personal calendar feed (issue 185), against the real local Postgres and RLS.
// The edge function itself is not served locally (see docs/test-env.md); src/tests covers it.

const env = getStackEnv();
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(env.apiUrl, env.serviceRoleKey, options);
const anon = createClient(env.apiUrl, env.anonKey, options);

const PUBLIC_RACE = '00000000-0000-4000-8000-0000000000e1'; // seed.sql
const OTHER_RACE = '00000000-0000-4000-8000-0000000000e3'; // seed.sql
const FROM = '2000-01-01';

async function signIn(email: string): Promise<{ client: SupabaseClient; userId: string }> {
  const client = createClient(env.apiUrl, env.anonKey, options);
  const { data, error } = await client.auth.signInWithPassword({ email, password: TEST_PASSWORD });
  if (error || !data.user) throw error ?? new Error(`Could not sign in ${email}`);
  return { client, userId: data.user.id };
}

async function rpc<T>(client: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await client.rpc(fn, args);
  if (error) throw error;
  return data as T;
}

const feedTitles = async (token: string) =>
  (await rpc<{ title: string }[]>(anon, 'personal_calendar_feed_events', { p_token: token, p_from: FROM })).map(r => r.title).sort();

test.describe('personal calendar feed (database)', () => {
  let user: Awaited<ReturnType<typeof signIn>>;
  let manager: Awaited<ReturnType<typeof signIn>>;
  let teamEventId: string;

  test.beforeAll(async () => {
    user = await signIn('user@test.local');
    manager = await signIn('manager@test.local');

    const { data, error } = await admin
      .from('events')
      .insert({ title: 'Feed team training', date: new Date().toISOString().slice(0, 10), location: 'Zolder', team_id: TEST_TEAM_ID })
      .select('id')
      .single();
    if (error) throw error;
    teamEventId = data.id;

    for (const [who, events] of [[user, [PUBLIC_RACE, teamEventId]], [manager, [OTHER_RACE]]] as const) {
      await who.client.from('user_event_selections').delete().eq('user_id', who.userId);
      const { error: selectError } = await who.client
        .from('user_event_selections')
        .insert(events.map(event_id => ({ user_id: who.userId, event_id })));
      if (selectError) throw selectError;
    }
  });

  test.afterAll(async () => {
    await admin.from('team_members').upsert({ user_id: user.userId, team_id: TEST_TEAM_ID }, { onConflict: 'user_id,team_id', ignoreDuplicates: true });
    await admin.from('user_event_selections').delete().in('user_id', [user.userId, manager.userId]);
    await admin.from('calendar_feed_tokens').delete().in('user_id', [user.userId, manager.userId]);
    await admin.from('events').delete().eq('id', teamEventId);
  });

  test('gives each user one unguessable token, the same on every call', async () => {
    const token = await rpc<string>(user.client, 'calendar_feed_token', { p_locale: 'fr' });
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(await rpc<string>(user.client, 'calendar_feed_token', { p_locale: 'en' })).toBe(token);
    expect(await rpc<string>(anon, 'personal_calendar_feed_locale', { p_token: token })).toBe('en');

    const { data: rows } = await user.client.from('calendar_feed_tokens').select('token');
    expect(rows).toEqual([{ token }]);
  });

  test('returns only the owner\'s selection, and nothing for an unknown token', async () => {
    const userToken = await rpc<string>(user.client, 'calendar_feed_token', { p_locale: 'nl' });
    const managerToken = await rpc<string>(manager.client, 'calendar_feed_token', { p_locale: 'nl' });

    expect(await feedTitles(userToken)).toEqual(['Feed team training', 'Test Cup Zolder']);
    expect(await feedTitles(managerToken)).toEqual(['Test 3 Nations Cup Dessel']);
    expect(await feedTitles('x'.repeat(43))).toEqual([]);
    expect(await rpc<string | null>(anon, 'personal_calendar_feed_locale', { p_token: 'x'.repeat(43) })).toBeNull();
  });

  test('keeps tokens away from other users and from anon', async () => {
    await rpc<string>(manager.client, 'calendar_feed_token', { p_locale: 'nl' });
    const { data: seen } = await user.client.from('calendar_feed_tokens').select('user_id');
    expect(seen?.map(r => r.user_id)).toEqual([user.userId]);

    const { error: readError } = await anon.from('calendar_feed_tokens').select('token');
    expect(readError).not.toBeNull();
    const { error: createError } = await anon.rpc('calendar_feed_token', { p_locale: 'nl' });
    expect(createError).not.toBeNull();
    const { error: writeError } = await user.client.from('calendar_feed_tokens').update({ token: 'x'.repeat(43) }).eq('user_id', user.userId);
    expect(writeError).not.toBeNull();
  });

  test('a reset makes the old token stop working at once', async () => {
    const old = await rpc<string>(user.client, 'calendar_feed_token', { p_locale: 'nl' });
    const fresh = await rpc<string>(user.client, 'reset_calendar_feed_token', { p_locale: 'nl' });
    expect(fresh).not.toBe(old);
    expect(await rpc<string | null>(anon, 'personal_calendar_feed_locale', { p_token: old })).toBeNull();
    expect(await feedTitles(old)).toEqual([]);
    expect(await feedTitles(fresh)).toContain('Test Cup Zolder');
  });

  test('drops team events once the user left the team', async () => {
    const token = await rpc<string>(user.client, 'calendar_feed_token', { p_locale: 'nl' });
    await admin.from('team_members').delete().eq('user_id', user.userId).eq('team_id', TEST_TEAM_ID);
    expect(await feedTitles(token)).toEqual(['Test Cup Zolder']);
  });

  test('an empty selection is an existing token without events', async () => {
    const token = await rpc<string>(manager.client, 'calendar_feed_token', { p_locale: 'nl' });
    await manager.client.from('user_event_selections').delete().eq('user_id', manager.userId);
    expect(await rpc<string>(anon, 'personal_calendar_feed_locale', { p_token: token })).toBe('nl');
    expect(await feedTitles(token)).toEqual([]);
  });
});
