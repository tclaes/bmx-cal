import type { AuthChangeEvent } from '@supabase/supabase-js';
import { supabase, authStorageKey } from '@data';
import { selectionService } from './selection.service';
import type { AdminUser, Team } from '@types';

async function fetchUserTeams(userId: string): Promise<{ allTeams: Team[]; managedTeams: Team[] }> {
  const [managersResult, membersResult] = await Promise.all([
    supabase
      .from('team_managers')
      .select('team:teams(id, name, created_at)')
      .eq('user_id', userId),
    supabase
      .from('team_members')
      .select('team:teams(id, name, created_at)')
      .eq('user_id', userId),
  ]);

  const managedTeams: Team[] = (managersResult.data ?? [])
    .map((row: { team: Team | Team[] }) => Array.isArray(row.team) ? row.team[0] : row.team)
    .filter((team): team is Team => Boolean(team));
  const memberTeams: Team[] = (membersResult.data ?? [])
    .map((row: { team: Team | Team[] }) => Array.isArray(row.team) ? row.team[0] : row.team)
    .filter((team): team is Team => Boolean(team));

  const allTeams = [...new Map([...managedTeams, ...memberTeams].map(t => [t.id, t])).values()];
  return { allTeams, managedTeams };
}

export class AuthService {
  static async login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  }

  static async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  /**
   * Whether this browser keeps a session, read without waiting for the network. A page can lay
   * out the signed-in view while getCurrentUser() still runs; the session can still turn out expired.
   */
  static hasStoredSession(): boolean {
    try {
      return localStorage.getItem(authStorageKey) !== null;
    } catch {
      // ignored: storage can be blocked (private mode); the page then waits for getCurrentUser().
      return false;
    }
  }

  static async getCurrentUser(): Promise<AdminUser | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    return this.toAdminUser(user);
  }

  static async isAdmin(): Promise<boolean> {
    const user = await this.getCurrentUser();
    return user?.role === 'admin';
  }

  static async isTeamManager(): Promise<boolean> {
    const user = await this.getCurrentUser();
    return user?.role === 'admin' || (user?.managedTeams?.length ?? 0) > 0;
  }

  static onAuthStateChange(callback: (user: AdminUser | null, event: AuthChangeEvent) => void) {
    return supabase.auth.onAuthStateChange((event, session) => {
      // Every way a session can end (logout, account deletion, expiry, another tab) must
      // drop the cached selection, so the next person to sign in on this browser does not
      // inherit it. Races selected while signed out are written after this point.
      if (event === 'SIGNED_OUT') {
        try {
          selectionService.clearLocalSelections();
        } catch (err) {
          // Storage can be unavailable (private mode, blocked); the auth state must still propagate.
          console.error('Clearing the cached selection failed', err);
        }
      }
      (async () => {
        callback(session?.user ? await this.toAdminUser(session.user) : null, event);
      })();
    });
  }

  private static async toAdminUser(user: { id: string; email?: string; app_metadata?: Record<string, unknown> }): Promise<AdminUser> {
    const role = (user.app_metadata?.role as string) || 'user';
    const { allTeams, managedTeams } = await fetchUserTeams(user.id);
    return { id: user.id, email: user.email || '', role, teams: allTeams, managedTeams };
  }
}
