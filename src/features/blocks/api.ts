import { supabase } from '@/shared/lib/supabase';
import type { BlockSession, SessionPatch } from './domain';

/** The block changed elsewhere (another device), or another block is already running. */
export class BlockConflictError extends Error {
  readonly reason: 'changed' | 'another-running';

  constructor(reason: 'changed' | 'another-running') {
    super(
      reason === 'another-running'
        ? 'Un autre bloc est déjà en cours, peut-être sur un autre appareil. L’écran a été mis à jour.'
        : 'Ce bloc a changé sur un autre appareil. L’écran a été mis à jour.',
    );
    this.name = 'BlockConflictError';
    this.reason = reason;
  }
}

interface PostgrestLikeError {
  code?: string;
  message?: string;
  details?: string;
}

/** Turns a refused write into a conflict when it is one. */
function toBlockError(error: PostgrestLikeError): unknown {
  if (error.code === '23505') {
    const text = `${error.message ?? ''} ${error.details ?? ''}`;
    return new BlockConflictError(
      text.includes('block_sessions_one_running') ? 'another-running' : 'changed',
    );
  }
  return error;
}

export async function fetchBlockSessions(day: string): Promise<BlockSession[]> {
  const { data, error } = await supabase.from('block_sessions').select('*').eq('day', day);
  if (error) throw error;
  return data;
}

/** The running session of the user, whatever its day (at most one). */
export async function fetchRunningSessions(): Promise<BlockSession[]> {
  const { data, error } = await supabase.from('block_sessions').select('*').eq('status', 'running');
  if (error) throw error;
  return data;
}

/** Recent finished sessions with a note, to show each block's last note. */
export async function fetchNotedSessions(
  itemIds: readonly string[],
  today: string,
): Promise<BlockSession[]> {
  if (itemIds.length === 0) return [];
  const { data, error } = await supabase
    .from('block_sessions')
    .select('*')
    .in('item_id', [...itemIds])
    .eq('status', 'done')
    .not('note', 'is', null)
    .lte('day', today)
    .order('day', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data;
}

/** First start of a block today: creates its session. */
export async function insertSession(
  itemId: string,
  day: string,
  patch: SessionPatch,
): Promise<BlockSession> {
  const { data, error } = await supabase
    .from('block_sessions')
    .insert({ item_id: itemId, day, ...patch })
    .select()
    .single();
  if (error) throw toBlockError(error);
  return data;
}

/**
 * Updates a session only if it is still in the state the screen showed (same status, same
 * `resumed_at`). Otherwise another device changed it: nothing is written, a conflict is thrown.
 */
export async function updateSession(
  session: Pick<BlockSession, 'id' | 'status' | 'resumed_at'>,
  patch: SessionPatch,
): Promise<BlockSession> {
  let query = supabase
    .from('block_sessions')
    .update(patch)
    .eq('id', session.id)
    .eq('status', session.status);
  query = session.resumed_at
    ? query.eq('resumed_at', session.resumed_at)
    : query.is('resumed_at', null);
  const { data, error } = await query.select();
  if (error) throw toBlockError(error);
  const row = data[0];
  if (!row) throw new BlockConflictError('changed');
  return row;
}
