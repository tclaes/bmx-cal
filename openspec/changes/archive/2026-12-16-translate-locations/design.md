# Design

## Context

A race has a free-text `location` (usually the venue or town, e.g. `Genk`) and an optional linked location row with `city` and `country`. `country` is stored either as an ISO code (`BE`) or as a name (`Latvia`, `België`). The location line is built by `formatLocation`: the free-text location, plus the city when the location does not already contain it.

## Decisions

### Countries: `Intl.DisplayNames`, no AI

`Intl.DisplayNames(locale, { type: 'region', fallback: 'none' })` is Baseline widely available and gives exact country names. On first use the module builds one lookup from every two-letter region code (`AA`–`ZZ` that the browser names) to its name in en, nl and fr, lower-cased. A stored value resolves when it is a known code or equals one of those names (case-insensitive, trimmed). The search then also tests the query against the three names. Unknown values match as stored.

### Cities: the Translator API, framed and checked

Place names are proper nouns, and a bare translation can turn a town into a word (`Zolder` is Dutch for "attic"). So the city is never sent alone. It is sent inside a short frame sentence in the source language, and the result is only accepted when the frame comes back as expected:

| Language | Frame | Expected start of the result |
|---|---|---|
| nl | `de stad {city}` | `de stad ` |
| fr | `la ville de {city}` | `la ville de ` or `la ville d’` / `la ville d'` |
| en | `the city of {city}` | `the city of ` |
| de | `die Stadt {city}` | – (source only) |

The part after the expected start, trimmed and without a trailing full stop, is the translated city. If the result does not start with the expected text, is empty, or is more than twice as long as the stored name plus 10 characters, the stored name is shown. The frames are a decision to check by hand in Chrome before merging (see Open questions).

**Source language.** The stored name has no language. It is taken from the location's resolved country: BE → nl then fr (the first that differs from the target and gives an accepted, changed result wins), NL → nl, FR/LU/MC → fr, DE/AT → de, GB/IE → en. Other or unknown countries are not translated. A source equal to the target is skipped: the stored name already is in that language.

**When models are used.** On page load the module only uses a pair whose `Translator.availability()` is `available`; creating it then needs no user activation. A `downloadable` pair is created (which downloads the model) only from the language switch's `change` handler, which carries user activation, and only for the source languages of the cities currently known. Without the API (Firefox, Safari, older Chrome, enterprise policy off) the module does nothing.

**Cache.** Results, also "keep as stored", are kept in `localStorage` under one versioned key (`bmx-place-names-v1`), keyed `source>target:city`. A city is translated at most once per pair per device. Translations run one at a time, in the order they were asked for.

**Reactivity.** `src/shared/utils/place-names.ts` exposes a readable store `cityName`, derived from the locale and the cache, whose value is a function `(city, country) => string`. A lookup that misses the cache returns the stored name and queues the translation; when it finishes the cache store updates and the views re-render. `getRaceView(event, tr, cityName?)` and `formatLocation(event, cityName?)` take it as an optional argument, so they stay pure and existing callers keep working.

**Where the city appears in the line.** When the free-text location equals the city, or contains it as a whole word, that occurrence is replaced by the translated city (`Brussel` → `Bruxelles`, `BMX Brussel` → `BMX Bruxelles`). When the city is shown after the location, the translated city is shown there.

### Search

`searchEvents` takes an optional `matchers` argument: the country names (from `country.ts`) and the shown city (from `cityName`). Both are additions: a race that matched before still matches.

## Risks / Trade-offs

- Machine translation of proper nouns can still be wrong even with the frame. Mitigation: the frame check, the length check, and the stored name as the fallback. Wrong results stay cached until the cache key version is bumped.
- Only Chromium browsers benefit; other visitors see what they see today.
- A model download is tens of MB. It only happens after an explicit language choice.

## Open questions

- Do the frames give good results in Chrome for real names (`Zolder`, `Heusden-Zolder`, `Brussel`, `Liège`, `Antwerpen`, `Gent`, `Dessel`)? To be checked by Tom in desktop Chrome before merging.
- Should the country also be shown (translated) in the location line or on the detail page? Today no country is shown there, only the code in normalized titles, so this change does not add it.
- Is downloading models after a language choice acceptable, or should translation only use models the browser already has?
