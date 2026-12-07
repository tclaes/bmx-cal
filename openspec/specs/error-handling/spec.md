# error-handling Specification

## Purpose
Defines how application code handles caught errors, so that failures are never dropped silently and stay diagnosable.

## Requirements

### Requirement: Catch blocks handle their errors
Every `catch` block and inline promise `.catch()` handler in application code under `src` (test files excepted) SHALL use its error (log it, report it, pass it on or rethrow it) or carry a `// ignored: <reason>` comment inside it. A catch that reports a translated message to the user SHALL also log the raw error. The lint rule only checks that the error is referenced, so it cannot tell a log from a translated message; this second rule is checked in code review.

#### Scenario: Swallowed error is flagged
- **WHEN** a catch block or inline `.catch()` handler neither references its error nor has an `// ignored: <reason>` comment
- **THEN** the `local/no-swallowed-errors` ESLint rule reports an error and CI fails

#### Scenario: Using it or marking it passes
- **WHEN** a catch logs, reports, passes on or rethrows its error, or has `// ignored: <reason>`
- **THEN** the rule reports nothing

#### Scenario: Marker without a reason
- **WHEN** a catch has `// ignored:` with nothing after it
- **THEN** the rule reports that the marker needs a reason

#### Scenario: Translated message without a log
- **WHEN** a catch shows the user a translated message built from its error but does not log the raw error
- **THEN** the lint rule passes it, and code review asks for the raw error to be logged as well

#### Scenario: Behaviour is unchanged
- **WHEN** a previously swallowed error is now logged or marked
- **THEN** what users see is unchanged; the only addition is a console warning with an area prefix
