import { isUniqueViolation } from '@/shared/lib/errors';
import { noteToJson, type Note } from '@/shared/lib/notes';
import { supabase } from '@/shared/lib/supabase';
import type { BlockSession, ItemCheck, ProfileOverride } from './domain';

/** Profile override for that day (v0.2 feature, already taken into account). */
export async function fetchOverrides(day: string): Promise<ProfileOverride[]> {
  const { data, error } = await supabase.from('profile_overrides').select('*').eq('day', day);
  if (error) throw error;
  return data;
}

export async function fetchChecks(day: string): Promise<ItemCheck[]> {
  const { data, error } = await supabase.from('item_checks').select('*').eq('day', day);
  if (error) throw error;
  return data;
}

export async function fetchBlockSessions(day: string): Promise<BlockSession[]> {
  const { data, error } = await supabase.from('block_sessions').select('*').eq('day', day);
  if (error) throw error;
  return data;
}

/**
 * Checks a task for the day. Already checked (e.g. from another device): the unique
 * constraint refuses the row, which counts as success (the caller reloads).
 */
export async function checkItem(
  itemId: string,
  day: string,
  note: Note | null,
): Promise<undefined> {
  const { error } = await supabase
    .from('item_checks')
    .insert({ item_id: itemId, day, note: note ? noteToJson(note) : null });
  if (error && !isUniqueViolation(error)) throw error;
  return undefined;
}

/** Unchecks a task for the day (its note goes with it). */
export async function uncheckItem(itemId: string, day: string): Promise<undefined> {
  const { error } = await supabase
    .from('item_checks')
    .delete()
    .eq('item_id', itemId)
    .eq('day', day);
  if (error) throw error;
  return undefined;
}

export async function updateCheckNote(
  itemId: string,
  day: string,
  note: Note | null,
): Promise<undefined> {
  const { error } = await supabase
    .from('item_checks')
    .update({ note: note ? noteToJson(note) : null })
    .eq('item_id', itemId)
    .eq('day', day);
  if (error) throw error;
  return undefined;
}
