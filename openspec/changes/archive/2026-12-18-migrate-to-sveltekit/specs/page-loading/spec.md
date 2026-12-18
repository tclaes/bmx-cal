## MODIFIED Requirements

### Requirement: Hashed assets are cached long-term
Build files whose names contain a content hash (SvelteKit's immutable folder, `/_app/immutable/`) SHALL be served with a cache lifetime of one year and marked immutable. HTML pages (prerendered pages and the `200.html` fallback), the service worker and `version.json` SHALL keep no-cache headers.

#### Scenario: Repeat visit
- **WHEN** a visitor returns after a deploy that changed no chunk
- **THEN** the browser reuses the cached `/_app/immutable/` files without revalidating them

#### Scenario: New release
- **WHEN** a visitor opens the site after a new release
- **THEN** the HTML page, the service worker and `version.json` are fetched fresh
