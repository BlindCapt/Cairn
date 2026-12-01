import { supabase } from '@/shared/lib/supabase';
import { startOfDayIso, type Capture, type CapturePatch } from './domain';

/**
 * Sends planned captures dated before `today` back to the inbox (never postponed automatically).
 * `today` is the user's local date (`YYYY-MM-DD`). Returns how many captures came back.
 */
export async function returnOverdueCaptures(today: string): Promise<number> {
  const { data, error } = await supabase.rpc('return_overdue_captures', { today });
  if (error) throw error;
  return data;
}

/** What the screens show: to sort, planned, and done today (local day). */
export async function fetchCaptures(today: string): Promise<Capture[]> {
  const { data, error } = await supabase
    .from('captures')
    .select('*')
    .or(`status.in.(inbox,planned),and(status.eq.done,done_at.gte.${startOfDayIso(today)})`)
    .order('created_at');
  if (error) throw error;
  return data;
}

export async function createCapture(text: string): Promise<Capture> {
  const { data, error } = await supabase.from('captures').insert({ text }).select().single();
  if (error) throw error;
  return data;
}

export async function updateCapture(id: string, patch: CapturePatch): Promise<Capture> {
  const { data, error } = await supabase
    .from('captures')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Permanent deletion (duplicates, typos). */
export async function deleteCapture(id: string): Promise<undefined> {
  const { error } = await supabase.from('captures').delete().eq('id', id);
  if (error) throw error;
  return undefined;
}
