// iCal generator shared by the app's file export and the calendar-feed and personal-calendar-feed functions.
// No imports and no Deno globals, so both the frontend build and Node tests can load it.

export interface ICalEvent {
  id: string;
  title: string;
  description?: string | null;
  date: string;
  end_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  location?: string | null;
  status?: string | null;
  event_type?: { name?: string | null } | null;
  location_details?: {
    name?: string | null;
    address?: string | null;
    city?: string | null;
    postal_code?: string | null;
    country?: string | null;
  } | null;
}

export interface ICalOptions {
  /** Name calendar apps show for the calendar. */
  calendarName?: string;
  /** Text of the calendar's description. */
  calendarDescription?: string;
  /** Put before the title of a cancelled event. */
  cancelledPrefix?: string;
}

const MAX_LINE_OCTETS = 75;

/** First day the subscription feeds hold: 1 January of the previous year, with the year as it is in Brussels. */
export function feedStartDate(now: Date): string {
  const year = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Brussels', year: 'numeric' }).format(now);
  return `${Number(year) - 1}-01-01`;
}

export function generateICalContent(events: ICalEvent[], options: ICalOptions = {}): string {
  const {
    calendarName = 'BMX Kalender',
    calendarDescription = 'BMX events, competitions, and shows',
    cancelledPrefix = '',
  } = options;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BMX Kalender//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeICalText(calendarName)}`,
    'X-WR-TIMEZONE:Europe/Brussels',
    `X-WR-CALDESC:${escapeICalText(calendarDescription)}`,
    'BEGIN:VTIMEZONE',
    'TZID:Europe/Brussels',
    'BEGIN:STANDARD',
    'DTSTART:19701025T030000',
    'RRULE:FREQ=YEARLY;BYDAY=-1SU;BYMONTH=10',
    'TZOFFSETFROM:+0200',
    'TZOFFSETTO:+0100',
    'TZNAME:CET',
    'END:STANDARD',
    'BEGIN:DAYLIGHT',
    'DTSTART:19700329T020000',
    'RRULE:FREQ=YEARLY;BYDAY=-1SU;BYMONTH=3',
    'TZOFFSETFROM:+0100',
    'TZOFFSETTO:+0200',
    'TZNAME:CEST',
    'END:DAYLIGHT',
    'END:VTIMEZONE',
  ];

  const dtstamp = formatICalDate(new Date());

  for (const event of events) {
    const title = event.status === 'cancelled' ? `${cancelledPrefix}${event.title}` : event.title;
    const locationStr = buildLocationString(event);
    const description = [
      event.description || '',
      event.event_type?.name ? `Type: ${event.event_type.name}` : '',
    ].filter(Boolean).join('\n\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.id}@bmx-events.local`,
      `DTSTAMP:${dtstamp}`,
      ...buildTimeLines(event),
      `SUMMARY:${escapeICalText(title)}`,
      description ? `DESCRIPTION:${escapeICalText(description)}` : '',
      locationStr ? `LOCATION:${escapeICalText(locationStr)}` : '',
      'STATUS:CONFIRMED',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');

  // Every content line ends with CRLF, the last one too (RFC 5545 3.1).
  return lines.filter(Boolean).map(foldLine).join('\r\n') + '\r\n';
}

function buildTimeLines(event: ICalEvent): string[] {
  if (!event.start_time) {
    return [
      `DTSTART;VALUE=DATE:${formatICalDateStr(event.date)}`,
      `DTEND;VALUE=DATE:${formatICalDateStrPlusOne(event.end_date || event.date)}`,
    ];
  }

  const start = formatICalDateTime(event.date, event.start_time);
  const end = formatICalDateTime(event.end_date || event.date, event.end_time || event.start_time);
  const dtstart = `DTSTART;TZID=Europe/Brussels:${start}`;
  // DTEND must be later than DTSTART (RFC 5545 3.8.2.2): with no known end, leave it out.
  return end > start ? [dtstart, `DTEND;TZID=Europe/Brussels:${end}`] : [dtstart];
}

function buildLocationString(event: ICalEvent): string {
  const details = event.location_details;
  if (!details) return event.location || '';
  return [details.name, details.address, details.city, details.postal_code, details.country]
    .filter(Boolean)
    .join(', ');
}

/** RFC 5545 3.1: lines are at most 75 octets; continuation lines start with a space. */
function foldLine(line: string): string {
  const parts: string[] = [];
  let part = '';
  let octets = 0;
  // Per code point, so a multi-byte character is never cut in two.
  for (const char of line) {
    const size = utf8Size(char.codePointAt(0)!);
    if (octets + size > MAX_LINE_OCTETS) {
      parts.push(part);
      part = ' ';
      octets = 1;
    }
    part += char;
    octets += size;
  }
  parts.push(part);
  return parts.join('\r\n');
}

function utf8Size(codePoint: number): number {
  if (codePoint < 0x80) return 1;
  if (codePoint < 0x800) return 2;
  if (codePoint < 0x10000) return 3;
  return 4;
}

function formatICalDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function formatICalDateTime(dateStr: string, timeStr: string): string {
  const [year, month, day] = dateStr.slice(0, 10).split('-');
  const [hour, minute] = timeStr.slice(0, 5).split(':');
  return `${year}${month}${day}T${hour}${minute}00`;
}

function formatICalDateStr(dateStr: string): string {
  return dateStr.slice(0, 10).replace(/-/g, '');
}

function formatICalDateStrPlusOne(dateStr: string): string {
  const d = new Date(dateStr.slice(0, 10));
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}

function escapeICalText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}
