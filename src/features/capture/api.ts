import { supabase } from '@/shared/lib/supabase';

/**
 * Sends planned captures dated before `today` back to the inbox (never postponed automatically).
 * `today` is the user's local date (`YYYY-MM-DD`). Returns how many captures came back.
 */
export async function returnOverdueCaptures(today: string): Promise<number> {
  const { data, error } = await supabase.rpc('return_overdue_captures', { today });
  if (error) throw error;
  return data;
}
