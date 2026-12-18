# Proposal

## Why

Locations are stored in one language. The calendar search only matches the country as it is stored on the location (`Latvia`, `BE`), so a Dutch visitor who searches `Letland` or a French visitor who searches `Belgique` finds nothing. City names are shown as stored too, so a French visitor sees `Brussel` and a Dutch visitor sees `Liège`.

Tracks GitHub issue 59, including its open question on city names: use the browser's built-in AI (the Translator API) for a simple translation, with the stored name as the fallback.

## What Changes

- New `src/shared/utils/country.ts`: resolve a stored country (ISO code or name in en, nl or fr) to an ISO 3166 code, and give its names in every supported language with `Intl.DisplayNames`. No AI, no list to maintain.
- The calendar search matches a race's country in en, nl and fr, whatever the selected language. Unresolved countries match as stored, as today.
- New `src/shared/utils/place-names.ts`: shows a city in the selected language with the browser's built-in Translator API where the browser offers it (Chrome 138+ on desktop, Edge). Results are cached on the device. Everywhere else, and whenever a translation is missing, doubtful or fails, the stored name is shown.
- The location line of the calendar rows, the hero, My Events and the event detail page uses the translated city. The search also matches the city as shown.
- The translation model is only downloaded after the visitor picks a language in the language switch. Without that, only models the browser already has are used.

## Capabilities

### Modified Capabilities

- `calendar-overview`: the search matches countries in every language and cities as shown; city names follow the selected language where the browser can translate them.

## Non-goals

- No change to stored locations, so no data migration and no new column.
- Event titles keep their places and country codes as stored (see the `Event titles follow the selected language` requirement).
- No translation on the server, and no paid translation service.
- Accent-insensitive search.
- The iCal feed and export keep the stored location.
