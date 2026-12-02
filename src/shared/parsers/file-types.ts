/** File extensions the event import accepts. Kept apart from the parsers so the upload form can use it without loading them. */
export function getSupportedFileTypes(): string {
  return '.csv,.xlsx,.xls,.ics,.ical,.pdf,.jpg,.jpeg,.png,.webp';
}
