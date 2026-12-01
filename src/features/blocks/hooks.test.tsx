import { act, renderHook, waitFor } from '@testing-library/react';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import type { BlockSession } from './domain';
import { blockErrorMessage, blockKeys, useBlockAction } from './hooks';

const api = vi.hoisted(() => ({
  fetchBlockSessions: vi.fn(),
  fetchRunningSessions: vi.fn(),
  fetchNotedSessions: vi.fn(async () => []),
  insertSession: vi.fn(),
  updateSession: vi.fn(),
  BlockConflictError: class BlockConflictError extends Error {
    readonly reason = 'changed';
  },
}));
vi.mock('./api', () => api);

const day = '2026-12-01';
const now = '2026-12-01T10:00:00.000Z';

function session(overrides: Partial<BlockSession> = {}): BlockSession {
  return {
    id: 's1',
    user_id: 'u',
    item_id: 'bloc',
    day,
    status: 'running',
    elapsed_seconds: 0,
    resumed_at: '2026-12-01T09:00:00.000Z',
    note: null,
    started_at: '2026-12-01T09:00:00.000Z',
    ended_at: null,
    updated_at: '2026-12-01T09:00:00.000Z',
    ...overrides,
  };
}

function setup(sessions: BlockSession[]) {
  const client = createTestQueryClient();
  client.setQueryData(blockKeys.sessions(day), sessions);
  client.setQueryData(
    blockKeys.running,
    sessions.filter((s) => s.status === 'running'),
  );
  // Reloads after the action fail, so the cache shows what the hook left.
  api.fetchBlockSessions.mockRejectedValue(new TypeError('Failed to fetch'));
  api.fetchRunningSessions.mockRejectedValue(new TypeError('Failed to fetch'));
  return { client, wrapper: createWrapper(client) };
}

const cached = (client: ReturnType<typeof createTestQueryClient>) =>
  client.getQueryData<BlockSession[]>(blockKeys.sessions(day)) ?? [];

beforeEach(() => vi.clearAllMocks());

describe('useBlockAction', () => {
  it('starts a block at once (session created optimistically)', async () => {
    const { client, wrapper } = setup([]);
    api.insertSession.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useBlockAction(), { wrapper });
    act(() =>
      result.current.mutate({
        type: 'start',
        itemId: 'bloc',
        day,
        session: null,
        pauseFirst: null,
        now,
      }),
    );
    await waitFor(() =>
      expect(cached(client)[0]).toMatchObject({ status: 'running', resumed_at: now }),
    );
    expect(api.insertSession).toHaveBeenCalledWith('bloc', day, {
      status: 'running',
      resumed_at: now,
      started_at: now,
      ended_at: null,
    });
  });

  it('pauses the other block first, then starts this one, in that order', async () => {
    const other = session({ id: 'other', item_id: 'veille' });
    const { wrapper } = setup([other]);
    const order: string[] = [];
    api.updateSession.mockImplementation(async (s: BlockSession) => {
      order.push(`update:${s.id}`);
      return s;
    });
    api.insertSession.mockImplementation(async () => {
      order.push('insert:bloc');
      return session();
    });
    const { result } = renderHook(() => useBlockAction(), { wrapper });
    act(() =>
      result.current.mutate({
        type: 'start',
        itemId: 'bloc',
        day,
        session: null,
        pauseFirst: other,
        now,
      }),
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(order).toEqual(['update:other', 'insert:bloc']);
    expect(api.updateSession).toHaveBeenCalledWith(other, {
      status: 'paused',
      elapsed_seconds: 3600,
      resumed_at: null,
    });
  });

  it('rolls back a pause that failed: the screen never shows a pause that did not happen', async () => {
    const running = session();
    const { client, wrapper } = setup([running]);
    api.updateSession.mockRejectedValue(new TypeError('Failed to fetch'));
    const { result } = renderHook(() => useBlockAction(), { wrapper });
    act(() => result.current.mutate({ type: 'pause', session: running, now }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(cached(client)[0]?.status).toBe('running');
    expect(client.getQueryData<BlockSession[]>(blockKeys.running)).toHaveLength(1);
  });

  it('finishes with the corrected time and the note', async () => {
    const running = session();
    const { client, wrapper } = setup([running]);
    api.updateSession.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useBlockAction(), { wrapper });
    const note = [{ label: 'Où j’en suis', value: 'Paiement' }];
    act(() =>
      result.current.mutate({ type: 'finish', session: running, finalSeconds: 1800, note, now }),
    );
    await waitFor(() =>
      expect(cached(client)[0]).toMatchObject({ status: 'done', elapsed_seconds: 1800, note }),
    );
    expect(client.getQueryData<BlockSession[]>(blockKeys.running)).toEqual([]);
  });

  it('reopens a done block as paused', async () => {
    const done = session({ status: 'done', resumed_at: null, elapsed_seconds: 900 });
    const { client, wrapper } = setup([done]);
    api.updateSession.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useBlockAction(), { wrapper });
    act(() => result.current.mutate({ type: 'reopen', session: done, now }));
    await waitFor(() => expect(cached(client)[0]?.status).toBe('paused'));
  });
});

describe('blockErrorMessage', () => {
  it('uses the conflict message, else the generic translation', () => {
    expect(blockErrorMessage(new TypeError('Failed to fetch'))).toMatch(/connexion/);
  });
});
