/**
 * Notes taken when validating an item or finishing a block.
 * Stored as a frozen copy `[{ label, value }]`, so history stays readable even if the
 * item's note fields change later.
 */
import type { Json } from '@/types/database';

export interface NoteEntry {
  label: string;
  value: string;
}

export type Note = NoteEntry[];

/** Builds the frozen copy from the field labels and the typed values (values trimmed). */
export function buildNote(labels: readonly string[], values: readonly string[]): Note {
  return labels.map((label, index) => ({ label, value: (values[index] ?? '').trim() }));
}

/** True when every value is empty (or there is no field). */
export function isNoteEmpty(values: readonly string[]): boolean {
  return values.every((value) => value.trim() === '');
}

/** Reads a stored note safely; anything unexpected gives null. */
export function parseNote(json: Json | null | undefined): Note | null {
  if (!Array.isArray(json)) return null;
  const entries: Note = [];
  for (const entry of json) {
    if (
      typeof entry === 'object' &&
      entry !== null &&
      !Array.isArray(entry) &&
      typeof entry.label === 'string' &&
      typeof entry.value === 'string'
    ) {
      entries.push({ label: entry.label, value: entry.value });
    }
  }
  return entries.length > 0 ? entries : null;
}

/** The entries worth showing (non-empty values). */
export function filledEntries(note: Note | null): Note {
  return (note ?? []).filter((entry) => entry.value.trim() !== '');
}

/** For saving: the note as JSON. */
export function noteToJson(note: Note): Json {
  return note.map((entry) => ({ label: entry.label, value: entry.value }));
}
