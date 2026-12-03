import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toUserMessage } from '@/shared/lib/errors';
import type { Note } from '@/shared/lib/notes';
import {
  BlockConflictError,
  fetchBlockSessions,
  fetchNotedSessions,
  fetchRunningSessions,
  insertSession,
  updateSession,
} from './api';
import {
  finishPatch,
  pausePatch,
  reopenPatch,
  startPatch,
  type BlockSession,
  type SessionPatch,
} from './domain';

export const blockKeys = {
  all: ['blocks'] as const,
  sessions: (day: string) => ['blocks', 'sessions', day] as const,
  running: ['blocks', 'running'] as const,
  notes: (day: string, itemIds: readonly string[]) => ['blocks', 'notes', day, ...itemIds] as const,
};

export function useBlockSessions(day: string) {
  return useQuery({ queryKey: blockKeys.sessions(day), queryFn: () => fetchBlockSessions(day) });
}

export function useRunningSessions() {
  return useQuery({ queryKey: blockKeys.running, queryFn: fetchRunningSessions });
}

export function useNotedSessions(itemIds: readonly string[], day: string) {
  return useQuery({
    queryKey: blockKeys.notes(day, itemIds),
    queryFn: () => fetchNotedSessions(itemIds, day),
  });
}

/** French message for a failed block action (conflicts explain themselves). */
export function blockErrorMessage(error: unknown): string {
  return error instanceof BlockConflictError ? error.message : toUserMessage(error);
}

export type BlockAction =
  | {
      type: 'start';
      itemId: string;
      day: string;
      session: BlockSession | null;
      /** Another running session, paused first (in that order). */
      pauseFirst: BlockSession | null;
      now: string;
    }
  | { type: 'pause'; session: BlockSession; now: string }
  | { type: 'finish'; session: BlockSession; finalSeconds: number; note: Note | null; now: string }
  | { type: 'reopen'; session: BlockSession; now: string };

/** The writes of an action, in order: [session to update (or null to create), patch]. */
function plan(action: BlockAction): { session: BlockSession | null; patch: SessionPatch }[] {
  switch (action.type) {
    case 'start':
      return [
        ...(action.pauseFirst
          ? [{ session: action.pauseFirst, patch: pausePatch(action.pauseFirst, action.now) }]
          : []),
        { session: action.session, patch: startPatch(action.session, action.now) },
      ];
    case 'pause':
      return [{ session: action.session, patch: pausePatch(action.session, action.now) }];
    case 'finish':
      return [
        {
          session: action.session,
          patch: finishPatch(action.finalSeconds, action.note, action.now),
        },
      ];
    case 'reopen':
      return [{ session: action.session, patch: reopenPatch() }];
  }
}

async function run(action: BlockAction): Promise<undefined> {
  for (const { session, patch } of plan(action)) {
    if (session) await updateSession(session, patch);
    else if (action.type === 'start') await insertSession(action.itemId, action.day, patch);
  }
  return undefined;
}

interface Snapshot {
  entries: [readonly unknown[], unknown][];
}

/** Applies the planned writes to the cached lists, so the screen changes at once. */
function applyOptimistic(client: QueryClient, action: BlockAction) {
  for (const { session, patch } of plan(action)) {
    const day = session?.day ?? (action.type === 'start' ? action.day : '');
    const row: BlockSession = session
      ? ({ ...session, ...patch } as BlockSession)
      : ({
          id: `pending-${action.type === 'start' ? action.itemId : ''}`,
          user_id: '',
          item_id: action.type === 'start' ? action.itemId : '',
          day,
          elapsed_seconds: 0,
          note: null,
          updated_at: action.now,
          status: 'running',
          resumed_at: null,
          started_at: null,
          ended_at: null,
          ...patch,
        } as BlockSession);

    client.setQueryData<BlockSession[]>(blockKeys.sessions(day), (rows) => {
      if (!rows) return rows;
      return rows.some((r) => r.id === row.id)
        ? rows.map((r) => (r.id === row.id ? row : r))
        : [...rows, row];
    });
    client.setQueryData<BlockSession[]>(blockKeys.running, (rows) => {
      if (!rows) return rows;
      const others = rows.filter((r) => r.id !== row.id);
      return row.status === 'running' ? [...others, row] : others;
    });
  }
}

/**
 * Start / pause / finish / reopen. Optimistic, rolled back on failure; a conflict with
 * another device reloads the blocks so the screen never lies about the real state.
 */
export function useBlockAction() {
  const client = useQueryClient();
  return useMutation<undefined, unknown, BlockAction, Snapshot>({
    mutationFn: run,
    onMutate: async (action) => {
      await client.cancelQueries({ queryKey: blockKeys.all });
      const entries = client.getQueriesData({ queryKey: blockKeys.all }) as Snapshot['entries'];
      applyOptimistic(client, action);
      return { entries };
    },
    onError: (_error, _action, context) => {
      for (const [key, data] of context?.entries ?? []) client.setQueryData(key, data);
    },
    onSettled: () => client.invalidateQueries({ queryKey: blockKeys.all }),
  });
}
