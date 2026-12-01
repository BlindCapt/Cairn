/**
 * Local calendar days, as `YYYY-MM-DD` strings.
 *
 * "Today" is always the user's local date, computed on the client and passed
 * explicitly to the server (e.g. `return_overdue_captures(today)`).
 * Never use `toISOString()` for this: it converts to UTC and can shift the day.
 */

/** Returns the user's local calendar date as `YYYY-MM-DD`. */
export function toLocalISODate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `YYYY-MM-DD` → a Date at local noon that day (noon: safe from daylight saving shifts). */
export function parseISODate(day: string): Date {
  const match = ISO_DAY.exec(day);
  if (!match) throw new Error(`Invalid day: ${day}`);
  const [, year, month, date] = match;
  return new Date(Number(year), Number(month) - 1, Number(date), 12);
}

/** Adds (or removes) whole calendar days. */
export function addDays(day: string, amount: number): string {
  const date = parseISODate(day);
  date.setDate(date.getDate() + amount);
  return toLocalISODate(date);
}

/** ISO weekday, as in `week_schedule`: 1 = Monday … 7 = Sunday. */
export function isoWeekday(day: string): number {
  const weekday = parseISODate(day).getDay(); // 0 = Sunday
  return weekday === 0 ? 7 : weekday;
}

/** "mardi" → "Mardi". */
export function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('fr-FR') + text.slice(1);
}

const longFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const longFormatWithYear = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const shortFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const shortFormatWithYear = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function sameYear(day: string, today: string): boolean {
  return day.slice(0, 4) === today.slice(0, 4);
}

/** "mardi 1 décembre" (with the year when it is not the current one). */
export function formatLongDate(day: string, today: string = toLocalISODate()): string {
  const format = sameYear(day, today) ? longFormat : longFormatWithYear;
  return format.format(parseISODate(day));
}

/** "lun. 30 nov." (with the year when it is not the current one). */
export function formatShortDate(day: string, today: string = toLocalISODate()): string {
  const format = sameYear(day, today) ? shortFormat : shortFormatWithYear;
  return format.format(parseISODate(day));
}

/**
 * A day relative to today, for labels such as a note's date:
 * "Aujourd’hui", "Hier", "Demain", otherwise "Lun. 30 nov.".
 */
export function formatRelativeDay(day: string, today: string = toLocalISODate()): string {
  if (day === today) return 'Aujourd’hui';
  if (day === addDays(today, -1)) return 'Hier';
  if (day === addDays(today, 1)) return 'Demain';
  return capitalize(formatShortDate(day, today));
}
