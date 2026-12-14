# Spec Delta

## ADDED Requirements

### Requirement: Dev server runs without a service worker
The app served by the Vite dev server (`npm run dev`, `npm run dev:remote`) SHALL NOT register a service worker, and SHALL remove a service worker and its `bmx-calendar-*` caches left by an earlier dev session, so that a reload always shows the current code. Production builds, including `npm run preview`, SHALL keep registering it.

#### Scenario: Fresh dev session
- **WHEN** the developer opens the app on the dev server in a browser without a worker for that origin
- **THEN** no service worker is registered

#### Scenario: Worker left by an earlier dev session
- **WHEN** the browser still has a worker and caches from an earlier dev session on that origin
- **THEN** the worker is unregistered, its caches are deleted and the page loads the current code from the dev server

#### Scenario: Production build
- **WHEN** the app is served from a build (`npm run preview` or a deploy)
- **THEN** it registers `/sw.js`, stamped with the release version, as before
