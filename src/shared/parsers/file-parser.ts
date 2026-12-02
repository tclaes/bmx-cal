import type { ParsedEvent } from '@types';

// Each parser is imported only for its own file type, so a CSV import never downloads xlsx (and vice versa).
export async function parseFile(file: File): Promise<ParsedEvent[]> {
  const extension = file.name.split('.').pop()?.toLowerCase();

  switch (extension) {
    case 'csv':
      return (await import('./csv-parser')).parseCSV(file);
    case 'xlsx':
    case 'xls':
      return (await import('./excel-parser')).parseExcel(file);
    case 'ics':
    case 'ical':
      return (await import('./ical-parser')).parseICalendar(file);
    case 'pdf':
      return (await import('./pdf-parser')).parsePDF(file);
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'webp':
      return (await import('./image-parser')).parseImage(file);
    default:
      throw new Error(`Unsupported file type: ${extension}`);
  }
}
