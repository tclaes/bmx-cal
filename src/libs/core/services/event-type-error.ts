/** The name of an event type is already used in the same scope (the same team, or among public types). */
export class EventTypeNameTakenError extends Error {
  constructor(name?: string) {
    super(name ? `A type named "${name}" already exists` : 'Event type name already exists');
    this.name = 'EventTypeNameTakenError';
  }
}
