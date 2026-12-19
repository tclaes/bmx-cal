## ADDED Requirements

### Requirement: Skeleton placeholder
While content of a known shape loads in the browser, the page SHALL show grey placeholder shapes in the size of that content instead of a spinner, so the content replaces them without moving the rest of the page. Placeholders SHALL use colour tokens, SHALL pulse only when the visitor does not prefer reduced motion, and SHALL be hidden from assistive technology; the loading region SHALL carry `aria-busy="true"` and one translated loading status text.

#### Scenario: Reduced motion
- **WHEN** the visitor prefers reduced motion
- **THEN** the placeholders are shown without animation

#### Scenario: Screen reader
- **WHEN** a region with placeholders is read by a screen reader
- **THEN** one loading status is announced, not each placeholder

#### Scenario: Content arrives
- **WHEN** the data has loaded
- **THEN** the placeholders are replaced by the content without a layout shift of the content above or beside them
