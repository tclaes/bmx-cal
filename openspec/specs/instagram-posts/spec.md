# instagram-posts Specification

## Purpose

A weekly Instagram post on @bmxkalender.be that announces the coming races, with a preview email for the admin the day before.

## Requirements

### Requirement: Weekly race post
While the `instagram_posts` feature flag is on, the system SHALL publish at most one Instagram post per week, on Thursday, that announces the races from that Friday up to and including the next Thursday.

#### Scenario: Weekend with races
- **WHEN** the post job runs on a Thursday and the period has two public races
- **THEN** one post is published that announces both

#### Scenario: Week without races
- **WHEN** the period has no public race that is not cancelled
- **THEN** no preview is sent and nothing is posted

#### Scenario: Race on a weekday
- **WHEN** a race starts on the Tuesday after the weekend
- **THEN** the post of the Thursday before it announces that race

### Requirement: Races in the post
A post SHALL contain every public race with a day in the period, in Belgium or abroad, with the races in Belgium first, and MUST NOT contain team events or cancelled races. Rows of the same event type at the same location on consecutive days SHALL be shown as one entry with its first and last day within the period.

#### Scenario: Race of several days
- **WHEN** the European Cup in Verona is stored as three rows from 5 to 7 March
- **THEN** the post shows it once, with the dates 5 to 7 March

#### Scenario: Rounds with different titles
- **WHEN** the combined rows have different titles, such as "Round 1" and "Round 2"
- **THEN** the entry shows the name of the event type

#### Scenario: Belgian races first
- **WHEN** the period has a European Cup in Italy on Friday and a race in Wilrijk on Sunday
- **THEN** the card and the caption list Wilrijk first

#### Scenario: Country unknown
- **WHEN** a race in the period has no location or no country
- **THEN** it is listed after the races in Belgium, and the preview names it so the admin can add its location

#### Scenario: Only a race abroad
- **WHEN** the only race of the period is a World Cup round in the United States
- **THEN** a post announces it

#### Scenario: Wrong end date
- **WHEN** a race on 7 March has 7 April as its end date
- **THEN** the preview warns the admin about that race, and the post shows no date after the end of the period

#### Scenario: Two races at the same track
- **WHEN** two races of the same type at the same location have a day without racing between them
- **THEN** the post shows them as two entries

#### Scenario: Team event
- **WHEN** a team event falls in the period
- **THEN** the post does not mention it

### Requirement: Card and caption
A post SHALL have a card image with the dates, race type, title and place of the races and the address bmxkalender.be, a caption that lists every race in Dutch and French, and an alt text that lists the races.

#### Scenario: Race abroad
- **WHEN** a race is not in Belgium
- **THEN** the card and the caption name its country

#### Scenario: More races than fit
- **WHEN** the period has more than five entries
- **THEN** the card shows four and the number of remaining races, and the caption lists all of them

### Requirement: Preview for the admin
The system SHALL email the card and the caption to the admin the day before the post, also while the feature flag is off.

#### Scenario: Preview
- **WHEN** the preview job runs on a Wednesday and the coming period has a race
- **THEN** the admin receives the card and the caption by email

#### Scenario: Trial period
- **WHEN** the feature flag is off
- **THEN** previews are sent and nothing is posted

#### Scenario: No preview was made
- **WHEN** the post job runs, the period has a race and there is no preview for it
- **THEN** nothing is posted and the admin receives an email about it

### Requirement: Stop a post
The admin SHALL be able to stop a single week's post without affecting later weeks.

#### Scenario: Skipped week
- **WHEN** the admin marks a week to be skipped after its preview
- **THEN** nothing is posted that week, and the next race week is posted as usual

### Requirement: Current race data
A post SHALL use the race data at the moment of posting.

#### Scenario: Cancelled after the preview
- **WHEN** one of two races is cancelled between the preview and the post
- **THEN** the post announces only the other race

#### Scenario: Only race cancelled after the preview
- **WHEN** the only race of the period is cancelled after the preview
- **THEN** nothing is posted

### Requirement: No duplicate posts
The system MUST NOT publish two posts for the same period by itself, also when a job runs twice or Instagram's answer is lost.

#### Scenario: Job runs twice
- **WHEN** the post job runs a second time for the same period
- **THEN** no second post is published

#### Scenario: Unknown result
- **WHEN** the request that publishes the post times out
- **THEN** the system does not repeat it, and the admin is asked by email to check the profile

### Requirement: Failures are reported
The system SHALL email the admin when a preview, a post or the renewal of the access token fails, with the step that failed and without the access token.

#### Scenario: Instagram refuses the image
- **WHEN** Instagram refuses the image after the allowed attempts
- **THEN** nothing is posted and the admin receives an email that names the step and the error

#### Scenario: Post interrupted halfway
- **WHEN** a post job stopped without a result
- **THEN** the next preview job reports it to the admin by email

### Requirement: Access token
The system SHALL renew the Instagram access token every week before it expires. The token MUST NOT be readable by visitors or signed-in users, and MUST NOT appear in logs or emails.

#### Scenario: Winter
- **WHEN** there are no races for three months
- **THEN** the token is still valid at the first race of the season

#### Scenario: Visitor reads the table
- **WHEN** a visitor or a signed-in user queries the credentials table
- **THEN** they get no rows or an error, and never the token

### Requirement: Protected function
Only the scheduler and admins SHALL be able to start a preview or a post.

#### Scenario: Anonymous caller
- **WHEN** someone calls the function without a valid scheduler token or admin session
- **THEN** the call is refused and nothing is sent or posted
