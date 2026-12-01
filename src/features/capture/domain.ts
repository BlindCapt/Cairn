/**
 * Capture rules (pure functions). See docs/mvp-plan.md §6.5 and Lot 6.
 * A planned task that is not done is never postponed: it comes back to the Capture.
 */
import { addDays, capitalize, formatShortDate } from '@/shared/lib/dates';
import type { Tables, TablesUpdate } from '@/types/database';

export type Capture = Tables<'captures'>;
export type CapturePatch = Pick<
  TablesUpdate<'captures'>,
  'status' | 'planned_date' | 'done_at' | 'returned' | 'text'
>;

export const CAPTURE_MAX = 500;

/** Trimmed text, or the reason it cannot be saved. */
export function validateCaptureText(
  text: string,
): { ok: true; text: string } | { ok: false; error: string } {
  const trimmed = text.trim();
  if (trimmed === '') return { ok: false, error: 'Écris quelque chose avant d’ajouter.' };
  if (trimmed.length > CAPTURE_MAX) {
    return { ok: false, error: `${trimmed.length} caractères, ${CAPTURE_MAX} au maximum.` };
  }
  return { ok: true, text: trimmed };
}

// ---------------------------------------------------------------------------
// Transitions (§6.5): the columns to write.
// ---------------------------------------------------------------------------

/** → Aujourd'hui or → a date (today or later). A re-planned task is no longer "returned". */
export function planPatch(day: string): CapturePatch {
  return { status: 'planned', planned_date: day, done_at: null, returned: false };
}

/** → Traité. */
export function archivePatch(): CapturePatch {
  return { status: 'archived', planned_date: null };
}

/** Undo of "Traité": back exactly where it was. */
export function restorePatch(
  previous: Pick<Capture, 'status' | 'planned_date' | 'done_at' | 'returned'>,
): CapturePatch {
  return {
    status: previous.status,
    planned_date: previous.planned_date,
    done_at: previous.done_at,
    returned: previous.returned,
  };
}

/** Checked in "Juste aujourd'hui": done (the planned date is cleared, as the schema requires). */
export function completePatch(now: string): CapturePatch {
  return { status: 'done', planned_date: null, done_at: now };
}

/** Unchecked in "Juste aujourd'hui": planned for today again. */
export function uncompletePatch(today: string): CapturePatch {
  return { status: 'planned', planned_date: today, done_at: null };
}

/** "Retirer d'aujourd'hui" or "Remettre dans la Capture": back to the inbox, no date. */
export function unplanPatch(): CapturePatch {
  return { status: 'inbox', planned_date: null, done_at: null };
}

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

/** Returned tasks first (oldest planned date first), then new ones (most recent first). */
export function sortInbox(captures: readonly Capture[]): Capture[] {
  const inbox = captures.filter((c) => c.status === 'inbox');
  const returned = inbox
    .filter((c) => c.returned)
    .sort(
      (a, b) =>
        (a.original_date ?? '').localeCompare(b.original_date ?? '') ||
        a.created_at.localeCompare(b.created_at),
    );
  const fresh = inbox
    .filter((c) => !c.returned)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return [...returned, ...fresh];
}

export interface PlannedGroup {
  day: string;
  captures: Capture[];
}

/** Upcoming planned tasks (after today), grouped by date. */
export function groupUpcoming(captures: readonly Capture[], today: string): PlannedGroup[] {
  const groups = new Map<string, Capture[]>();
  for (const capture of captures) {
    if (capture.status !== 'planned' || !capture.planned_date || capture.planned_date <= today)
      continue;
    groups.set(capture.planned_date, [...(groups.get(capture.planned_date) ?? []), capture]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, list]) => ({
      day,
      captures: list.sort((a, b) => a.created_at.localeCompare(b.created_at)),
    }));
}

/** Local midnight of `day`, as an ISO timestamp (to find what was done today). */
export function startOfDayIso(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, date ?? 1).toISOString();
}

/**
 * "Juste aujourd'hui": tasks planned for today, then those done today (they stay visible,
 * checked, until the end of the day).
 */
export function justToday(captures: readonly Capture[], today: string): Capture[] {
  const start = Date.parse(startOfDayIso(today));
  const end = Date.parse(startOfDayIso(addDays(today, 1)));
  const planned = captures.filter((c) => c.status === 'planned' && c.planned_date === today);
  const done = captures.filter((c) => {
    if (c.status !== 'done' || !c.done_at) return false;
    const at = Date.parse(c.done_at);
    return at >= start && at < end;
  });
  return [...planned, ...done].sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export interface DateShortcut {
  day: string;
  label: string;
}

/** "Demain", then the next days ("Jeu. 3 déc."…). */
export function dateShortcuts(today: string, count = 6): DateShortcut[] {
  return Array.from({ length: count }, (_, index) => {
    const day = addDays(today, index + 1);
    return { day, label: index === 0 ? 'Demain' : capitalize(formatShortDate(day, today)) };
  });
}

/** A chosen date is valid from today on (past dates are refused). */
export function isPlannableDay(day: string, today: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= today;
}
