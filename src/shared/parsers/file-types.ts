/**
 * The file types the event import accepts, mapped to the parser that reads them.
 * `getSupportedFileTypes` (the upload filter) and `parseFile` both derive from this list,
 * and `parseFile` must have a loader for every parser named here, so they cannot drift apart.
 * Kept apart from the parsers so the upload form can use it without loading them.
 */
export const PARSER_BY_EXTENSION = {
  csv: 'csv',
  xlsx: 'excel',
  xls: 'excel',
  ics: 'ical',
  ical: 'ical',
  pdf: 'pdf',
  jpg: 'image',
  jpeg: 'image',
  png: 'image',
  webp: 'image',
} as const;

export type SupportedExtension = keyof typeof PARSER_BY_EXTENSION;
export type ParserKind = (typeof PARSER_BY_EXTENSION)[SupportedExtension];

export function isSupportedExtension(extension: string | undefined): extension is SupportedExtension {
  return extension !== undefined && Object.hasOwn(PARSER_BY_EXTENSION, extension);
}

export function getSupportedFileTypes(): string {
  return Object.keys(PARSER_BY_EXTENSION).map((extension) => `.${extension}`).join(',');
}
