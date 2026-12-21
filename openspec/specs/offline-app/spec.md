# offline-app Specification

## Purpose

How the installed app and the browser keep working offline and across releases: the service worker at `/sw.js`, which pages it caches, and how a new release takes over from the previous worker.

## Requirements

### Requirement: Offline shell
The service worker SHALL serve pages network-first and, when the network is unavailable, fall back to the cached page for that address or else the cached app shell, so the installed app still opens offline.

#### Scenario: Installed app offline
- **WHEN** a user opens the installed app without a connection after having used it before
- **THEN** the app opens and shows the cached shell instead of a browser error

### Requirement: Never cached
The service worker SHALL always fetch `/version.json` and `/calendar.ics` from the network, and SHALL never cache a response for another origin or a non-GET request.

#### Scenario: Release check
- **WHEN** the app checks `/version.json`
- **THEN** the response comes from the network, not from the service worker cache

### Requirement: One cache per release
The service worker SHALL use a cache named after the release version and delete caches of other releases when it activates.

#### Scenario: New release activates
- **WHEN** the worker of a new release activates
- **THEN** caches of earlier releases are deleted

### Requirement: Handover from the previous service worker
Browsers that installed the service worker of the app before the migration SHALL end up on the new service worker without manual steps, without keeping old caches, and without losing push notifications.

#### Scenario: Installed app updates across the migration
- **WHEN** a user with the old installed app opens it after the migration release
- **THEN** the new worker replaces the old one in the same registration (`/sw.js`), the old caches are deleted and the app shows the new release

#### Scenario: Push after the migration
- **WHEN** a user who had push notifications on before the migration release opens the app once after it
- **THEN** they keep receiving push notifications without turning them on again

### Requirement: Race pages are cached when visited
The service worker SHALL NOT download the prerendered race pages in advance. It SHALL cache a race page when a visitor opens it, so that page opens offline afterwards.

#### Scenario: Visited race offline
- **WHEN** a user opens a prerendered race page online and later opens it again without a connection
- **THEN** the cached race page is shown

#### Scenario: Race never visited
- **WHEN** a user without a connection opens a race page they never opened before
- **THEN** the app shell opens instead of a browser error
