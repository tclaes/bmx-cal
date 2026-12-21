# Proposal

## Why

Release 1.5.0 replaced the custom cookie banner with Google's consent message (Privacy & messaging). That message is published but does not appear on bmxkalender.be, most likely because AdSense has not approved the site yet (tests in `docs/ads.md`, "Consent"). So no visitor can consent, Google Analytics stays cookieless for everyone, and the footer's Cookie settings does nothing. Approval is weeks away at best.

## What Changes

- A small own cookie banner for Google Analytics cookies only (nl/fr/en), non-modal, with equal accept and reject buttons.
- It steps aside by itself as soon as Google's message handles the visitor, and its stored choice is then removed.
- Cookie settings opens whichever of the two is in use.
- Choices stored by the banner before 1.5.0 still count for analytics; their ad choice is ignored.
- Privacy policy and docs describe the temporary situation.

## Non-goals

- No ad consent in the own banner: only Google's certified message may allow ads.
- No feature flag: the switch follows what Google's script reports.

## Capabilities

### Modified Capabilities

- `analytics`: who asks for analytics consent, and when Google's message takes over.
