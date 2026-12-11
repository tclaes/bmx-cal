import { describe, it, expect } from 'vitest';
import { generateICalContent } from '../../supabase/functions/_shared/ical';
import { parseICalendar } from '../shared/parsers/ical-parser';

describe('iCal export and import', () => {
  it('brings a title and description longer than one line back unchanged', async () => {
    const title = 'Belgian Cycling Cup round three at the Oostende track with a very long name';
    const description = 'Doors open at eight and racing starts at ten so bring your own helmet and plates';
    const content = generateICalContent([
      { id: 'race-1', title, description, date: '2027-05-01', start_time: '09:30:00', end_time: '17:00:00' },
    ]);
    // Guard: the export really is folded, otherwise this test proves nothing.
    expect(content).toMatch(/\r\n /);

    const [event] = await parseICalendar(new File([content], 'bmx-events.ics'));
    expect(event.title).toBe(title);
    expect(event.description).toBe(description);
    expect(event.date).toBe('2027-05-01');
  });

  it('brings commas, semicolons, backslashes and line breaks back unchanged', async () => {
    const title = 'Cup; round 3, Oostende \\ Belgium';
    const description = 'First line, with a comma\n\nType: CV; second part';
    const location = 'Track, 8400 Oostende';
    const content = generateICalContent([{ id: 'race-2', title, description, location, date: '2027-05-01' }]);

    const [event] = await parseICalendar(new File([content], 'bmx-events.ics'));
    expect(event.title).toBe(title);
    expect(event.description).toBe(description);
    expect(event.location).toBe(location);
  });
});
