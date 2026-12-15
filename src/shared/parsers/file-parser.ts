import type { ParsedEvent } from '@types';
import { PARSER_BY_EXTENSION, isSupportedExtension, type ParserKind } from './file-types';
import { importOrReload } from '@shared/utils';

/** `eventTypes` are the type names the import may use; only the PDF and image parsers pass them to the AI. */
type Parse = (file: File, eventTypes?: string[]) => Promise<ParsedEvent[]>;

// Each parser is imported only for its own file type, so a CSV import never downloads xlsx (and vice versa).
// The Record type makes a parser kind added to file-types.ts without a loader here a type error.
const loaders: Record<ParserKind, () => Promise<Parse>> = {
  csv: async () => (await import('./csv-parser')).parseCSV,
  excel: async () => (await import('./excel-parser')).parseExcel,
  ical: async () => (await import('./ical-parser')).parseICalendar,
  pdf: async () => (await import('./pdf-parser')).parsePDF,
  image: async () => (await import('./image-parser')).parseImage,
};

/**
 * A parser chunk that fails to load (an open tab after a deploy) reloads the page once, like
 * pages do, but only while the upload that asked for it is still shown (`isActive`).
 */
const loadParser = (kind: ParserKind, isActive: () => boolean) => importOrReload(`parser:${kind}`, loaders[kind], isActive);

export async function parseFile(
  file: File,
  isActive: () => boolean = () => true,
  eventTypes: string[] = [],
): Promise<ParsedEvent[]> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!isSupportedExtension(extension)) throw new Error(`Unsupported file type: ${extension}`);
  const parse = await loadParser(PARSER_BY_EXTENSION[extension], isActive);
  return parse(file, eventTypes);
}
