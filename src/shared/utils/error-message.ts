/**
 * Converts a thrown error into a message that is safe to show to a visitor.
 *
 * Errors coming back from the database or the auth service contain internal
 * detail (table names, column names, policy and constraint names) that must
 * never reach the interface. Only a small set of known, user-actionable auth
 * messages is passed through; everything else falls back to a generic sentence.
 */

import { get } from 'svelte/store';
import { t, type Translations } from '../../i18n';

const SAFE_MESSAGE_PATTERNS: Array<{ match: RegExp; key: keyof Translations['errors'] }> = [
  { match: /invalid login credentials/i, key: 'badLogin' },
  { match: /email not confirmed/i, key: 'emailNotConfirmed' },
  { match: /password should be at least/i, key: 'passwordTooShort' },
  { match: /same as the old password/i, key: 'samePassword' },
  { match: /rate limit|too many requests|too many messages/i, key: 'tooManyAttempts' },
  { match: /network|failed to fetch/i, key: 'network' },
];

export function toUserMessage(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : '';

  for (const { match, key } of SAFE_MESSAGE_PATTERNS) {
    if (match.test(raw)) return get(t).errors[key];
  }

  return fallback;
}
