// The generator is shared with the calendar-feed edge function, which cannot import from src/.
export { generateICalContent } from '../../../supabase/functions/_shared/ical';

export function downloadICalFile(content: string, filename: string = 'bmx-events.ics'): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
