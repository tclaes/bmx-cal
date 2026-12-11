## ADDED Requirements

### Requirement: Admin-chosen type colors
A color stored on an event type SHALL be applied at runtime through a custom property set on the label, not as a literal in a component or `.ts` file. The label text color SHALL be chosen from the design tokens by contrast against that color, at least 4.5:1.

#### Scenario: Runtime color
- **WHEN** a type has color `#f97316`
- **THEN** the label sets it through a custom property and the guard tests for color literals still pass
