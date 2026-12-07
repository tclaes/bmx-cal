import type { ParsedEvent } from '@types';
import { PARSER_BY_EXTENSION, isSupportedExtension, type ParserKind } from './file-types';

type Parse = (file: File) => Promise<ParsedEvent[]>;

// Each parser is imported only for its own file type, so a CSV import never downloads xlsx (and vice versa).
// The Record type makes a parser kind added to file-types.ts without a loader here a type error.
const loaders: Record<ParserKind, () => Promise<Parse>> = {
  csv: async () => (await import('./csv-parser')).parseCSV,
  excel: async () => (await import('./excel-parser')).parseExcel,
  ical: async () => (await import('./ical-parser')).parseICalendar,
  pdf: async () => (await import('./pdf-parser')).parsePDF,
  image: async () => (await import('./image-parser')).parseImage,
};

export async function parseFile(file: File): Promise<ParsedEvent[]> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!isSupportedExtension(extension)) throw new Error(`Unsupported file type: ${extension}`);
  const parse = await loaders[PARSER_BY_EXTENSION[extension]]();
  return parse(file);
}
