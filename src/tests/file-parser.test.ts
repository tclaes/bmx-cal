import { describe, it, expect, vi } from 'vitest';

const loaded = vi.hoisted(() => ({ csv: 0, excel: 0, ical: 0, pdf: 0, image: 0 }));

vi.mock('../shared/parsers/csv-parser', () => {
  loaded.csv++;
  return { parseCSV: vi.fn(async () => [{ title: 'From CSV' }]) };
});
vi.mock('../shared/parsers/excel-parser', () => {
  loaded.excel++;
  return { parseExcel: vi.fn(async () => [{ title: 'From Excel' }]) };
});
vi.mock('../shared/parsers/ical-parser', () => {
  loaded.ical++;
  return { parseICalendar: vi.fn(async () => [{ title: 'From iCal' }]) };
});
vi.mock('../shared/parsers/pdf-parser', () => {
  loaded.pdf++;
  return { parsePDF: vi.fn(async () => [{ title: 'From PDF' }]) };
});
vi.mock('../shared/parsers/image-parser', () => {
  loaded.image++;
  return { parseImage: vi.fn(async () => [{ title: 'From image' }]) };
});

import { parseFile } from '../shared/parsers/file-parser';
import { getSupportedFileTypes } from '../shared/parsers/file-types';

const file = (name: string) => new File(['x'], name);

describe('parseFile', () => {
  it('loads only the CSV parser for a CSV file', async () => {
    await expect(parseFile(file('races.csv'))).resolves.toEqual([{ title: 'From CSV' }]);
    expect(loaded).toEqual({ csv: 1, excel: 0, ical: 0, pdf: 0, image: 0 });
  });

  it('loads the Excel parser for xlsx and xls files', async () => {
    await expect(parseFile(file('races.xlsx'))).resolves.toEqual([{ title: 'From Excel' }]);
    await expect(parseFile(file('races.XLS'))).resolves.toEqual([{ title: 'From Excel' }]);
    expect(loaded.excel).toBe(1);
  });

  it('rejects unsupported file types', async () => {
    await expect(parseFile(file('races.docx'))).rejects.toThrow('Unsupported file type: docx');
  });
});

describe('getSupportedFileTypes', () => {
  it('lists every extension in the parser map', () => {
    expect(getSupportedFileTypes().split(',')).toEqual(
      ['.csv', '.xlsx', '.xls', '.ics', '.ical', '.pdf', '.jpg', '.jpeg', '.png', '.webp'],
    );
  });
});

describe('parser map', () => {
  const expected = { csv: 'From CSV', excel: 'From Excel', ical: 'From iCal', pdf: 'From PDF', image: 'From image' };

  it('routes every accepted extension to its own parser', async () => {
    const { PARSER_BY_EXTENSION } = await import('../shared/parsers/file-types');
    for (const [extension, kind] of Object.entries(PARSER_BY_EXTENSION)) {
      await expect(parseFile(file(`races.${extension}`)), extension).resolves.toEqual([{ title: expected[kind] }]);
    }
  });
});
