import { test, expect } from '@playwright/test';
import { signIn } from './sign-in';

// Who may look up email addresses, against the real local Postgres. An account without a role
// has no `role` claim at all, which only a real session shows.

test.describe('user lookup (database)', () => {
  test('a normal user gets no email addresses', async () => {
    const { client, userId } = await signIn('user@test.local');

    const all = await client.rpc('get_all_users');
    expect(all.error?.message).toBe('Access denied');
    expect(all.data).toBeNull();

    const byId = await client.rpc('get_users_by_ids', { user_ids: [userId] });
    expect(byId.error?.message).toBe('Access denied');
  });

  test('a team manager cannot list everyone and finds only people of their own team', async () => {
    const outsider = await signIn('admin@test.local');
    const { client, userId } = await signIn('manager@test.local');

    const all = await client.rpc('get_all_users');
    expect(all.error?.message).toBe('Access denied');

    const byId = await client.rpc('get_users_by_ids', { user_ids: [userId, outsider.userId] });
    expect(byId.error).toBeNull();
    expect(byId.data).toEqual([{ id: userId, email: 'manager@test.local' }]);
  });

  test('an admin can list everyone', async () => {
    const { client } = await signIn('admin@test.local');

    const { data, error } = await client.rpc('get_all_users');
    expect(error).toBeNull();
    expect((data as { email: string }[]).map((row) => row.email)).toEqual(
      expect.arrayContaining(['admin@test.local', 'manager@test.local', 'user@test.local']),
    );
  });
});
