import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getStackEnv } from '../scripts/test-env/stack';
import { TEST_PASSWORD } from '../scripts/test-env/users';

export const env = getStackEnv();
export const options = { auth: { persistSession: false, autoRefreshToken: false } };

/** A client with the session of a seeded user, for tests that call the local database directly. */
export async function signIn(email: string): Promise<{ client: SupabaseClient; userId: string }> {
  const client = createClient(env.apiUrl, env.anonKey, options);
  const { data, error } = await client.auth.signInWithPassword({ email, password: TEST_PASSWORD });
  if (error || !data.user) throw error ?? new Error(`Could not sign in ${email}`);
  return { client, userId: data.user.id };
}
