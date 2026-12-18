import type { EventWithDetails, AdminUser, Team, AccessRule, LinkItem } from '../../types';

/** The parts of a user that access rules look at. */
export type AccessUser = { role?: string | null; managedTeams?: string[] | { id: string }[] } | null;

/** Does the user match a route's or link's access rule? No rule means public. */
export function isAccessGranted(access: AccessRule | undefined, user: AccessUser): boolean {
  if (!access || access === 'public') return true;
  if (!user) return false;
  switch (access) {
    case 'authenticated':
      return true;
    case 'admin':
      return user.role === 'admin';
    case 'teamManager':
      return user.role === 'admin' || (user.managedTeams?.length ?? 0) > 0;
  }
}

/**
 * The links this user may see, in list order: hidden by access rule, and by feature flag unless
 * the flag's key is in `enabledFlags` (so flags that are off, unknown or not loaded hide the link).
 */
export function visibleLinks<T extends LinkItem>(
  links: readonly T[],
  user: AccessUser,
  enabledFlags: ReadonlySet<string>,
): T[] {
  return links.filter(
    (link) => isAccessGranted(link.access, user) && (!link.featureFlag || enabledFlags.has(link.featureFlag)),
  );
}

/**
 * Can the current user access the "Create my calendar" feature?
 * Today: any authenticated user.
 * Later: will be gated on a role/permission on AdminUser (e.g. user.role === 'member'
 * or a dedicated permission flag). The single call site lets us tighten this without
 * hunting down UI checks.
 */
export function canAccessMyCalendar(user: AdminUser | null): boolean {
  return user !== null;
}

export function canEditEvent(event: EventWithDetails, user: AdminUser | null): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const managedTeamIds = new Set((user.managedTeams ?? []).map(t => t.id));
  if (managedTeamIds.size > 0 && event.team_id && managedTeamIds.has(event.team_id)) return true;
  return false;
}

export function getInitialTeamExpandedState(teams: Team[], user: AdminUser | null): Record<string, boolean> {
  const isManagerOnly = user !== null && user.role !== 'admin' && (user.managedTeams ?? []).length > 0;
  return Object.fromEntries(teams.map(t => [t.id, isManagerOnly]));
}
