# Spec Delta

## ADDED Requirements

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
