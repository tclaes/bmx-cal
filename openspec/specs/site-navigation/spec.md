# site-navigation Specification

## Purpose
Defines how the global navigation bar at the top of every page behaves, so users can always reach navigation, language switching and sign-in without scrolling back up.

## Requirements

### Requirement: Navigation bar stays pinned while scrolling
The navigation bar SHALL remain visible at the top of the viewport while the page content scrolls, on every page and at every viewport width.

#### Scenario: Scrolling a long page on desktop
- **WHEN** a user on a desktop viewport (1024px or wider) scrolls down a page taller than the viewport, such as the calendar overview
- **THEN** the navigation bar remains fully visible at the top of the viewport

#### Scenario: Scrolling a long page on mobile
- **WHEN** a user on a mobile viewport (narrower than 1024px) scrolls down a page taller than the viewport
- **THEN** the navigation bar, including the menu toggle, remains fully visible at the top of the viewport

### Requirement: Mobile menu fits within the viewport
When the mobile menu is open, it SHALL fit in the viewport space below the navigation bar and SHALL scroll on its own when its items do not fit, so every menu item stays reachable.

#### Scenario: Opening the menu on a short screen
- **WHEN** a user opens the mobile menu on a viewport too short to show all menu items, after scrolling down the page
- **THEN** the user can scroll within the menu to reach and activate its last item

#### Scenario: Menu fits without scrolling
- **WHEN** a user opens the mobile menu on a viewport tall enough to show all menu items
- **THEN** all menu items are visible without scrolling

### Requirement: Pinned bar does not hide navigation targets
Content that the user navigates to within a page SHALL come to rest below the pinned navigation bar, not underneath it.

#### Scenario: Following an in-page link
- **WHEN** a user follows an in-page link to a section, such as an entry in a guide page's table of contents
- **THEN** the section heading is visible below the navigation bar

#### Scenario: Using the skip link
- **WHEN** a keyboard user activates the "Skip to main content" link
- **THEN** focus moves to the main content and its start is visible below the navigation bar

### Requirement: Sticky page elements sit below the bar
Page elements that themselves stay pinned while scrolling SHALL rest below the navigation bar without being covered by it.

#### Scenario: Calendar filter sidebar on desktop
- **WHEN** a user on a desktop viewport scrolls the calendar overview
- **THEN** the filter sidebar stays fully visible below the navigation bar

### Requirement: Navigation bar layering
The pinned navigation bar SHALL render above page content and below dropdowns, modals, toasts, the cookie consent banner and the install prompt.

#### Scenario: Page content scrolls underneath
- **WHEN** a user scrolls page content past the navigation bar
- **THEN** the content passes underneath the bar and does not cover it

#### Scenario: Overlay opened while scrolled
- **WHEN** a dropdown, modal or toast opens while the pinned bar is visible
- **THEN** the overlay is displayed above the navigation bar

### Requirement: Navigation links follow the user's access
The navigation SHALL show exactly the page links whose access rule the current user passes, in the same order on desktop and in the mobile menu: Events, My calendar, News, then Admin (admins only), Team manager (admins and team managers), and Profile (signed-in users). After the page links it SHALL show Sign in for signed-out visitors and Sign out for signed-in users.

#### Scenario: Signed-out visitor
- **WHEN** a signed-out visitor views the navigation
- **THEN** it shows Events, My calendar, News and Sign in, and no Admin, Team manager, Profile or Sign out

#### Scenario: Signed-in user without a team
- **WHEN** a signed-in user who is not an admin and manages no team views the navigation
- **THEN** it shows Events, My calendar, News, Profile and Sign out, and no Admin or Team manager

#### Scenario: Team manager
- **WHEN** a signed-in user who manages a team views the navigation
- **THEN** it shows Events, My calendar, News, Team manager, Profile and Sign out, and does not show Admin

#### Scenario: Admin
- **WHEN** an admin views the navigation
- **THEN** it shows Events, My calendar, News, Admin, Team manager, Profile and Sign out

#### Scenario: Same links in the mobile menu
- **WHEN** a user opens the mobile menu
- **THEN** it shows the same links in the same order as the desktop navigation for that user

### Requirement: Active navigation link
The navigation SHALL mark the link for the current page as active, on desktop and in the mobile menu. The Events link SHALL also be active on event detail pages.

#### Scenario: Page with its own link
- **WHEN** the user is on `/news`
- **THEN** the News link is marked active and no other link is

#### Scenario: Event detail page
- **WHEN** the user is on `/events/<id>`
- **THEN** the Events link is marked active

#### Scenario: Page without a link
- **WHEN** the user is on a page that has no navigation link, such as `/about`
- **THEN** no link is marked active

### Requirement: Mobile menu closes predictably
The mobile menu SHALL close when the user presses Escape, follows a link in it, or widens the viewport to the desktop layout (1024px or wider). When it closes, the menu toggle SHALL report `aria-expanded="false"`.

#### Scenario: Escape
- **WHEN** the mobile menu is open and the user presses Escape
- **THEN** the menu closes and the toggle reports `aria-expanded="false"`

#### Scenario: Following a link
- **WHEN** the user activates a link in the mobile menu
- **THEN** the app navigates to that page and the menu closes

#### Scenario: Widening to the desktop layout
- **WHEN** the mobile menu is open and the viewport is widened to 1024px or more
- **THEN** the menu closes and the desktop navigation links are shown

### Requirement: Page navigation uses real links
Every control that takes the user to another page of the app, such as the footer items, calls to action and back links, SHALL be a link with the page's URL, not a button. A plain left click SHALL open the page in place without a full page load. A Cmd, Ctrl, Shift or middle click SHALL be left to the browser, so the page opens in a new tab or window. Links to other sites SHALL open in a new tab. Controls that perform an action, such as the footer's cookie settings and version check, SHALL stay buttons.

#### Scenario: Footer pages are links
- **WHEN** a user or crawler reads the footer
- **THEN** About, Guide, News, Get in touch, Report a bug, Privacy Policy and Terms are links to their pages
- **AND** Cookie settings and the version check are buttons

#### Scenario: Plain click stays in the app
- **WHEN** a user clicks the Guide link in the footer
- **THEN** the guide opens without a full page load

#### Scenario: Modified click opens a new tab
- **WHEN** a user Ctrl-clicks or Cmd-clicks a call-to-action link such as "Browse all events" on the guide
- **THEN** the page opens in a new tab and the current page stays as it is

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
