## ADDED Requirements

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
