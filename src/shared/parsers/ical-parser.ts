import type { ParsedEvent } from '@types';

export async function parseICalendar(file: File): Promise<ParsedEvent[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const events = parseICalText(text);
        resolve(events);
      } catch (error) {
        reject(new Error('Failed to parse iCalendar file', { cause: error }));
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read iCalendar file'));
    };

    reader.readAsText(file);
  });
}

function parseICalText(text: string): ParsedEvent[] {
  const events: ParsedEvent[] = [];
  // A long line is folded: CRLF plus one space or tab continues it (RFC 5545 3.1).
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);

  let currentEvent: Partial<ParsedEvent> | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line === 'BEGIN:VEVENT') {
      currentEvent = {};
    } else if (line === 'END:VEVENT' && currentEvent) {
      if (currentEvent.title && currentEvent.date) {
        events.push(currentEvent as ParsedEvent);
      }
      currentEvent = null;
    } else if (currentEvent) {
      const colonIndex = line.indexOf(':');
      if (colonIndex === -1) continue;

      const key = line.substring(0, colonIndex);
      const value = line.substring(colonIndex + 1);

      if (key.startsWith('SUMMARY')) {
        currentEvent.title = unescapeText(value);
      } else if (key.startsWith('DESCRIPTION')) {
        currentEvent.description = unescapeText(value);
      } else if (key.startsWith('DTSTART')) {
        const dateTime = parseDateTimeValue(value);
        currentEvent.date = dateTime.date;
        currentEvent.start_time = dateTime.time;
      } else if (key.startsWith('DTEND')) {
        currentEvent.end_time = parseDateTimeValue(value).time;
      } else if (key.startsWith('LOCATION')) {
        currentEvent.location = unescapeText(value);
      } else if (key.startsWith('CATEGORIES')) {
        currentEvent.event_type = value.split(',')[0];
      }
    }
  }

  return events;
}

/** Undoes the TEXT escapes of RFC 5545 3.3.11: \\ \; \, and \n. */
function unescapeText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_, char: string) => (char === 'n' || char === 'N' ? '\n' : char));
}

function parseDateTimeValue(value: string): { date: string; time?: string } {
  const cleanValue = value.replace(/[^0-9T]/g, '');

  if (cleanValue.length >= 8) {
    const year = cleanValue.substring(0, 4);
    const month = cleanValue.substring(4, 6);
    const day = cleanValue.substring(6, 8);
    const date = `${year}-${month}-${day}`;

    let time: string | undefined;
    if (cleanValue.length >= 13 && cleanValue.includes('T')) {
      const hour = cleanValue.substring(9, 11);
      const minute = cleanValue.substring(11, 13);
      time = `${hour}:${minute}`;
    }

    return { date, time };
  }

  return { date: '', time: undefined };
}
