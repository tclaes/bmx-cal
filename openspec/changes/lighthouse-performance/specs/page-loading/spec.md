# Spec Delta

## ADDED Requirements

### Requirement: Third-party scripts do not delay the first render
Google Analytics and AdSense scripts SHALL NOT be part of the page's initial HTML. They SHALL load only after the page has finished loading. The Consent Mode defaults SHALL still be set inline in the initial HTML, before any Google script runs.

#### Scenario: Visitor opens the calendar
- **WHEN** a visitor loads `/`
- **THEN** no Google Analytics or AdSense script is requested before the page's load event

#### Scenario: Consent defaults come first
- **WHEN** any Google script runs
- **THEN** the Consent Mode defaults (all storage denied) have already been set

### Requirement: Ads load only after ad consent
AdSense SHALL load only for visitors who have accepted ad cookies. A visitor who rejected ad cookies, or has not chosen yet, SHALL NOT download AdSense.

#### Scenario: Visitor has not chosen
- **WHEN** a visitor who has not answered the cookie banner loads a page
- **THEN** AdSense is not requested

#### Scenario: Visitor rejected
- **WHEN** a visitor who rejected non-essential cookies loads a page
- **THEN** AdSense is not requested

#### Scenario: Visitor accepts in the banner
- **WHEN** a visitor accepts all cookies in the cookie banner
- **THEN** AdSense loads without a page reload

#### Scenario: Returning visitor who accepted
- **WHEN** a visitor who accepted ad cookies earlier loads a page
- **THEN** AdSense loads after the page has loaded

### Requirement: Hashed assets are cached long-term
Files under `/assets/`, whose names contain a content hash, SHALL be served with a cache lifetime of one year and marked immutable. `index.html`, `sw.js` and `version.json` SHALL keep their no-cache headers.

#### Scenario: Repeat visit
- **WHEN** a visitor returns after a deploy that changed no chunk
- **THEN** the browser reuses the cached `/assets/` files without revalidating them

### Requirement: CI guards the performance score
Every pull request SHALL run Lighthouse (mobile preset, median of three runs) against the built calendar page and fail when the performance score is below 90.

#### Scenario: A change slows down the first load
- **WHEN** a pull request makes the calendar's mobile performance score drop below 90
- **THEN** the Lighthouse CI check fails
