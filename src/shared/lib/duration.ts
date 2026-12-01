/** Durations are stored as whole minutes; forms show them as hours + minutes. */

export interface DurationParts {
  hours: number;
  minutes: number;
}

/** 90 → { hours: 1, minutes: 30 }. Negative or fractional input is clamped / rounded. */
export function splitMinutes(total: number): DurationParts {
  const safe = Math.max(0, Math.round(total));
  return { hours: Math.floor(safe / 60), minutes: safe % 60 };
}

/** Keeps the digits of a typed value ("1 h" → "1"). */
export function digitsOnly(text: string): string {
  return text.replace(/\D/g, '');
}

/**
 * Hours and minutes as typed (digit strings) → total minutes, or null when both are empty.
 * Minutes above 59 are accepted and simply added ("0 h 90" → 90).
 */
export function partsToMinutes(hours: string, minutes: string): number | null {
  const h = digitsOnly(hours);
  const m = digitsOnly(minutes);
  if (h === '' && m === '') return null;
  return Number(h || 0) * 60 + Number(m || 0);
}

/** Total minutes → the two strings a form shows (empty when the part is 0). */
export function minutesToParts(total: number | null): { hours: string; minutes: string } {
  if (total === null) return { hours: '', minutes: '' };
  const { hours, minutes } = splitMinutes(total);
  if (hours === 0 && minutes === 0) return { hours: '', minutes: '0' };
  return { hours: hours ? String(hours) : '', minutes: minutes ? String(minutes) : '' };
}

/** 90 → "1 h 30", 45 → "45 min", 120 → "2 h". */
export function formatMinutes(total: number): string {
  const { hours, minutes } = splitMinutes(total);
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${String(minutes).padStart(2, '0')}`;
}
