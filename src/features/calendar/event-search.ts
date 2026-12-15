import type { EventWithDetails } from '@types';
import { localizeEventTitle } from '@shared/utils';
import type { EventTitleLabels } from '@shared/utils';

export function searchEvents(
  events: EventWithDetails[],
  query: string,
  /** The visitor's title labels, so a search also finds the title as it is shown. */
  titleLabels?: EventTitleLabels
): EventWithDetails[] {
  if (!query?.trim()) {
    return events;
  }

  const normalizedQuery = query.toLowerCase().trim();

  return events.filter(event => {
    return (
      event.title.toLowerCase().includes(normalizedQuery) ||
      (titleLabels ? localizeEventTitle(event.title, titleLabels).toLowerCase().includes(normalizedQuery) : false) ||
      event.location.toLowerCase().includes(normalizedQuery) ||
      event.description.toLowerCase().includes(normalizedQuery) ||
      (event.location_details?.city?.toLowerCase().includes(normalizedQuery) ?? false) ||
      (event.location_details?.country?.toLowerCase().includes(normalizedQuery) ?? false)
    );
  });
}
