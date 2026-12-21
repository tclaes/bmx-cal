## ADDED Requirements

### Requirement: Race pages are cached when visited
The service worker SHALL NOT download the prerendered race pages in advance. It SHALL cache a race page when a visitor opens it, so that page opens offline afterwards.

#### Scenario: Visited race offline
- **WHEN** a user opens a prerendered race page online and later opens it again without a connection
- **THEN** the cached race page is shown

#### Scenario: Race never visited
- **WHEN** a user without a connection opens a race page they never opened before
- **THEN** the app shell opens instead of a browser error
