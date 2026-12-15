/** Shorter names turn up inside unrelated ones, so they only match as a whole. */
const MIN_PARTIAL_NAME_LENGTH = 4;

/** Whether a location text from a file means the location with this name, ignoring case. */
export function matchesLocationName(text: string, name: string): boolean {
  const a = text.toLowerCase().trim();
  const b = name.toLowerCase().trim();
  if (a === b) return true;
  return Math.min(a.length, b.length) >= MIN_PARTIAL_NAME_LENGTH && (a.includes(b) || b.includes(a));
}
