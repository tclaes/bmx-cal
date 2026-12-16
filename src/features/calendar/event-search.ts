import type { EventWithDetails } from '@types';
import { localizeEventTitle, resolveCountryCode, countryNames } from '@shared/utils';
import type { EventTitleLabels, CityName } from '@shared/utils';

/** A stored country's names in en, nl and fr, or [] when it is no known country (it then matches as stored). */
function countryTerms(country: string | null | undefined): string[] {
  const code = resolveCountryCode(country);
  return code ? countryNames(code).map(name => name.toLowerCase()) : [];
}

export function searchEvents(
  events: EventWithDetails[],
  query: string,
  /** The visitor's title labels, so a search also finds the title as it is shown. */
  titleLabels?: EventTitleLabels,
  /** Shows the city in the visitor's language, so a search also finds the city as it is shown. */
  cityName?: CityName
): EventWithDetails[] {
  if (!query?.trim()) {
    return events;
  }

  const normalizedQuery = query.toLowerCase().trim();

  return events.filter(event => {
    const city = event.location_details?.city;
    const country = event.location_details?.country;
    return (
      event.title.toLowerCase().includes(normalizedQuery) ||
      (titleLabels ? localizeEventTitle(event.title, titleLabels).toLowerCase().includes(normalizedQuery) : false) ||
      event.location.toLowerCase().includes(normalizedQuery) ||
      event.description.toLowerCase().includes(normalizedQuery) ||
      (city?.toLowerCase().includes(normalizedQuery) ?? false) ||
      (city && cityName ? cityName(city, country).toLowerCase().includes(normalizedQuery) : false) ||
      (country?.toLowerCase().includes(normalizedQuery) ?? false) ||
      countryTerms(country).some(name => name.includes(normalizedQuery))
    );
  });
}
