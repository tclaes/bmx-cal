import { supabase } from '@data';

const OVERRIDE_TIMEOUT_MS = 3000;
const MANIFEST_TIMEOUT_MS = 5000;

/**
 * An AbortSignal that aborts after `ms`. AbortSignal.timeout() is missing in Safari < 16
 * and Chrome < 103, which Vite's default build target still includes.
 */
function timeoutSignal(ms: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

export interface RawReleaseOverride {
  minVersion: string | null;
  message: unknown;
}

/**
 * The override as read, or `ok: false` when it could not be read (offline, error, timeout).
 * `override: null` means the read worked and no override row exists: a failed read must not
 * look like a cleared override, or a check could drop an active mandatory update.
 */
export type OverrideResult = { ok: true; override: RawReleaseOverride | null } | { ok: false };

export class ReleaseService {
  /**
   * Fetch the published release information. Returns the parsed JSON, or null when it
   * cannot be fetched within 5 seconds or does not parse as JSON (e.g. the SPA fallback's index.html).
   * Shape validation is up to the caller.
   */
  static async fetchManifest(): Promise<unknown | null> {
    try {
      // A hung request would otherwise keep the shared in-flight check pending forever,
      // blocking every later check. Low priority: this background check must not compete
      // with requests the current view needs.
      const response = await fetch(`/version.json?ts=${Date.now()}`, {
        cache: 'no-store',
        priority: 'low',
        signal: timeoutSignal(MANIFEST_TIMEOUT_MS),
      });
      if (!response.ok) return null;
      // The SPA fallback answers unknown paths with index.html; parsing that throws,
      // and the store validates the shape of whatever does parse.
      return await response.json();
    } catch {
      // ignored: offline, a timeout or a non-JSON answer is normal here; the next check retries
      return null;
    }
  }

  /** Fetch the admin override of the minimum version. Returns `ok: false` on any error or timeout. */
  static async fetchOverride(): Promise<OverrideResult> {
    try {
      // Aborting (rather than only stopping to wait) also cancels the request itself.
      const { data, error } = await supabase
        .from('app_release_policy')
        .select('min_version, message')
        .eq('id', 1)
        .abortSignal(timeoutSignal(OVERRIDE_TIMEOUT_MS))
        .maybeSingle();
      if (error) return { ok: false };
      if (!data) return { ok: true, override: null };
      return { ok: true, override: { minVersion: data.min_version ?? null, message: data.message ?? null } };
    } catch {
      // ignored: offline or a timeout is normal here; the next check retries
      return { ok: false };
    }
  }
}
