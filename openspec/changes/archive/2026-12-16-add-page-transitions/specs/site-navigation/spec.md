## ADDED Requirements

### Requirement: Page changes cross-fade
When the visitor moves to another page (a link, `navigate()`, back or forward), the page content SHALL cross-fade to the new page using a view transition (300 ms, the new page rising 8px into place), in browsers that support `document.startViewTransition`. The navigation bar SHALL stay still during the transition. The transition SHALL start only once the new page's code has loaded, so the previous page stays on screen and usable meanwhile. Without browser support, when the visitor prefers reduced motion, on the first render and when the same route swaps its page, the page SHALL change instantly as before. A skipped or interrupted transition SHALL still show the right page and SHALL NOT log errors.

#### Scenario: Supporting browser
- **WHEN** a visitor in a browser with view transitions follows a link to another page, or goes back or forward
- **THEN** the page content cross-fades to the new page while the navigation bar stays still

#### Scenario: No browser support
- **WHEN** the browser has no `document.startViewTransition`
- **THEN** the page changes instantly, without errors

#### Scenario: Reduced motion
- **WHEN** the visitor prefers reduced motion
- **THEN** the page changes without an animation

#### Scenario: Slow page load
- **WHEN** the new page's code is still downloading
- **THEN** the previous page stays on screen and usable, and the transition starts only once the code has arrived

#### Scenario: Rapid navigation
- **WHEN** the visitor opens one page and then another before the first has loaded
- **THEN** the second page is shown and no errors are logged
