/**
 * Block rules (pure functions). See docs/mvp-plan.md §6.4 and Lot 5.
 * Elapsed time is always recomputed from timestamps, never accumulated tick by tick,
 * so it stays right after the phone sleeps and across devices.
 */
import { parseNote, type Note } from '@/shared/lib/notes';
import type { Tables, TablesUpdate } from '@/types/database';

export type BlockSession = Tables<'block_sessions'>;
export type BlockStatus = BlockSession['status'];

/** Seconds spent: stored time, plus the running stretch since `resumed_at`. */
export function elapsedSeconds(
  session: Pick<BlockSession, 'status' | 'elapsed_seconds' | 'resumed_at'> | null,
  nowMs: number,
): number {
  if (!session) return 0;
  if (session.status !== 'running' || !session.resumed_at) return session.elapsed_seconds;
  const running = Math.floor((nowMs - Date.parse(session.resumed_at)) / 1000);
  return session.elapsed_seconds + Math.max(0, running);
}

/** 125 → "2:05", 3725 → "1:02:05". */
export function formatChrono(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const ss = String(seconds).padStart(2, '0');
  if (hours === 0) return `${minutes}:${ss}`;
  return `${hours}:${String(minutes).padStart(2, '0')}:${ss}`;
}

/** 0 → "0 min", 2700 → "45 min", 5460 → "1 h 31" (rounded to the minute). */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.round(Math.max(0, totalSeconds) / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
}

/** No session yet means "to do". */
export function blockStatus(session: Pick<BlockSession, 'status'> | null): BlockStatus {
  return session?.status ?? 'todo';
}

const STATUS_LABELS: Record<BlockStatus, string> = {
  todo: 'À faire',
  running: 'En cours',
  paused: 'En pause',
  done: 'Fait',
};

export function statusLabel(status: BlockStatus): string {
  return STATUS_LABELS[status];
}

// ---------------------------------------------------------------------------
// Transitions: the columns to write. `now` is an ISO timestamp.
// ---------------------------------------------------------------------------

export type SessionPatch = Pick<
  TablesUpdate<'block_sessions'>,
  'status' | 'elapsed_seconds' | 'resumed_at' | 'started_at' | 'ended_at' | 'note'
>;

/** Start or resume: running from now; `started_at` is set only the first time. */
export function startPatch(
  session: Pick<BlockSession, 'started_at'> | null,
  now: string,
): SessionPatch {
  return {
    status: 'running',
    resumed_at: now,
    started_at: session?.started_at ?? now,
    ended_at: null,
  };
}

/** Pause: the running stretch is added to the stored time. */
export function pausePatch(
  session: Pick<BlockSession, 'status' | 'elapsed_seconds' | 'resumed_at'>,
  now: string,
): SessionPatch {
  return {
    status: 'paused',
    elapsed_seconds: elapsedSeconds(session, Date.parse(now)),
    resumed_at: null,
  };
}

/** Finish with the final (possibly corrected) time and the note. */
export function finishPatch(finalSeconds: number, note: Note | null, now: string): SessionPatch {
  return {
    status: 'done',
    elapsed_seconds: Math.max(0, Math.round(finalSeconds)),
    resumed_at: null,
    ended_at: now,
    note: note ? note.map((entry) => ({ label: entry.label, value: entry.value })) : null,
  };
}

/** Reopen a block done today: paused, its note kept (editable at the next finish). */
export function reopenPatch(): SessionPatch {
  return { status: 'paused', resumed_at: null, ended_at: null };
}

// ---------------------------------------------------------------------------
// Time correction in the finish sheet: 5-minute steps, never below 0.
// ---------------------------------------------------------------------------

export const TIME_STEP_SECONDS = 5 * 60;

export function adjustTime(seconds: number, steps: number): number {
  return Math.max(0, seconds + steps * TIME_STEP_SECONDS);
}

// ---------------------------------------------------------------------------
// Carousel and notes
// ---------------------------------------------------------------------------

/** Blocks not done first (keeping the profile order), then done ones. */
export function sortForCarousel<T extends { session: Pick<BlockSession, 'status'> | null }>(
  blocks: readonly T[],
): T[] {
  const notDone = blocks.filter((block) => blockStatus(block.session) !== 'done');
  const done = blocks.filter((block) => blockStatus(block.session) === 'done');
  return [...notDone, ...done];
}

export interface LastNote {
  day: string;
  note: Note;
}

/**
 * The note of the most recent "done" session of this block, up to today
 * (today's counts once the block is done). Sessions without a note are skipped.
 */
export function findLastNote(
  sessions: readonly Pick<BlockSession, 'item_id' | 'day' | 'status' | 'note' | 'ended_at'>[],
  itemId: string,
  today: string,
): LastNote | null {
  const candidates = sessions
    .filter((s) => s.item_id === itemId && s.status === 'done' && s.day <= today)
    .map((s) => ({ day: s.day, endedAt: s.ended_at ?? '', note: parseNote(s.note) }))
    .filter((s): s is { day: string; endedAt: string; note: Note } =>
      Boolean(s.note?.some((entry) => entry.value.trim() !== '')),
    )
    .sort((a, b) =>
      a.day === b.day ? b.endedAt.localeCompare(a.endedAt) : b.day.localeCompare(a.day),
    );
  const latest = candidates[0];
  return latest ? { day: latest.day, note: latest.note } : null;
}

/** A block still running from an earlier day (forgotten, or past midnight). */
export function staleRunningSession<T extends Pick<BlockSession, 'status' | 'day'>>(
  running: readonly T[],
  today: string,
): T | null {
  return running.find((s) => s.status === 'running' && s.day < today) ?? null;
}

/** The running session of another block, if any (any day): starting this one needs a switch. */
export function otherRunningSession<T extends Pick<BlockSession, 'status' | 'item_id' | 'day'>>(
  running: readonly T[],
  itemId: string,
  day: string,
): T | null {
  return (
    running.find((s) => s.status === 'running' && !(s.item_id === itemId && s.day === day)) ?? null
  );
}
