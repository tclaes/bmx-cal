import type { EventMatch, ImportResult, ParsedEvent } from '@types';
import type { DismissedEvent, SkippedDuplicate } from './ImportReviewLists.svelte';

/**
 * Leaves certain duplicates out of the review (the existing event stays as it is) and attaches the
 * candidates to doubtful events, so the user decides on those. `matches` is in the events' order.
 */
export function splitDuplicates(events: ParsedEvent[], matches: EventMatch[]) {
  const paired = events.map((event, i) => ({ event, match: matches[i] }));
  const skipped: SkippedDuplicate[] = paired
    .filter(({ match }) => match.status === 'duplicate')
    .map(({ event, match }) => ({ event, existing: match.candidates[0] }));
  const review: ParsedEvent[] = paired
    .filter(({ match }) => match.status !== 'duplicate')
    .map(({ event, match }, order) => ({ ...event, review_order: order, ...(match.status === 'doubt' ? { match } : {}) }));
  return { review, skipped };
}

/** Existing events that parsed events other than `index` already update: two rows must not write to one. */
export function updateTargets(events: ParsedEvent[], index = -1): Set<string> {
  return new Set(
    events.flatMap((e, i) => (i !== index && e.match?.decision === 'update' && e.match.matchId ? [e.match.matchId] : [])),
  );
}

/** Puts a dismissed event back where it was. `at` is its new position. */
export function restoreDismissed(events: ParsedEvent[], item: DismissedEvent) {
  // A kept event goes back undecided, and so does one whose update target another event has taken since.
  const taken = updateTargets(events).has(item.event.match?.matchId ?? '');
  const event: ParsedEvent =
    item.event.match && (item.reason === 'kept' || taken)
      ? { ...item.event, match: { ...item.event.match, decision: undefined, matchId: undefined } }
      : item.event;
  // Back before the first event that originally came after it, whatever was dismissed in between.
  const firstLater = events.findIndex((e) => (e.review_order ?? 0) > (event.review_order ?? 0));
  const at = firstLater === -1 ? events.length : firstLater;
  return { events: [...events.slice(0, at), event, ...events.slice(at)], at };
}

export function matchSummary(event: ParsedEvent): string {
  const match = event.match;
  if (!match?.decision) return 'Possible duplicate: choose what to do';
  if (match.decision === 'new') return 'Possible duplicate: will be added as a new event';
  const target = match.candidates.find((c) => c.id === match.matchId);
  return target ? `Will update "${target.title}" (${target.date})` : 'Will update an existing event';
}

export function nothingNewMessage(skippedCount: number): string {
  if (skippedCount === 1) return 'The only event in this file already exists. There is nothing to import.';
  return `All ${skippedCount} events in this file already exist. There is nothing to import.`;
}

export function resultMessage(result: ImportResult, skippedCount: number): string {
  const skipped = skippedCount > 0 ? `, ${skippedCount} existing skipped` : '';
  const summary = `${result.added} added, ${result.updated} updated${skipped}`;
  if (result.success) return `Successfully imported events (${summary}).`;
  return `Imported events with ${result.errors.length} errors (${summary}).`;
}
