// The label rules are shared with the instagram-post edge function, which cannot import from src/.
import { relativeLuminance } from '@edge-shared/race-type';

export {
  getRaceTypeKey,
  getRaceTypeCode,
  getTypeStyle,
  readableText,
  relativeLuminance,
  type RaceTypeKey,
  type TypeStyle,
  type TypeStyleSource,
} from '@edge-shared/race-type';

/** Longest event type name. The AI prompt and the admin form share it so names stay distinguishable. */
export const MAX_EVENT_TYPE_NAME = 80;

/** Starting color for a new event type: the primary color role token. */
export function defaultTypeColor(): string {
  if (typeof document === 'undefined') return '';
  const value = getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim();
  return relativeLuminance(value) !== null ? value : '';
}
