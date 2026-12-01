import { BlockConflictError, insertSession, updateSession } from './api';

type Result = { data: unknown; error: unknown };
const db = vi.hoisted(() => ({
  result: { data: null, error: null } as Result,
  calls: [] as [string, unknown[]][],
}));

vi.mock('@/shared/lib/supabase', () => {
  function builder() {
    const chain: Record<string, unknown> = {};
    for (const method of ['select', 'insert', 'update', 'eq', 'is', 'single']) {
      chain[method] = (...args: unknown[]) => {
        db.calls.push([method, args]);
        return chain;
      };
    }
    chain.then = (resolve: (value: Result) => unknown) => Promise.resolve(db.result).then(resolve);
    return chain;
  }
  return { supabase: { from: () => builder() } };
});

const running = { id: 's1', status: 'running' as const, resumed_at: '2026-12-01T09:00:00+00:00' };

beforeEach(() => {
  db.calls = [];
  db.result = { data: null, error: null };
});

describe('updateSession', () => {
  it('only updates a session still in the state shown on screen', async () => {
    db.result = { data: [{ id: 's1' }], error: null };
    await updateSession(running, { status: 'paused', resumed_at: null, elapsed_seconds: 60 });
    expect(db.calls).toContainEqual(['eq', ['id', 's1']]);
    expect(db.calls).toContainEqual(['eq', ['status', 'running']]);
    expect(db.calls).toContainEqual(['eq', ['resumed_at', '2026-12-01T09:00:00+00:00']]);
  });

  it('matches a paused session on a null resumed_at', async () => {
    db.result = { data: [{ id: 's1' }], error: null };
    await updateSession({ id: 's1', status: 'paused', resumed_at: null }, { status: 'running' });
    expect(db.calls).toContainEqual(['is', ['resumed_at', null]]);
  });

  it('throws a conflict when another device changed the session (no row updated)', async () => {
    db.result = { data: [], error: null };
    await expect(updateSession(running, { status: 'paused' })).rejects.toMatchObject({
      name: 'BlockConflictError',
      reason: 'changed',
    });
  });

  it('throws a conflict when another block is already running', async () => {
    db.result = {
      data: null,
      error: {
        code: '23505',
        message: 'duplicate key value violates unique constraint "block_sessions_one_running"',
      },
    };
    const error = await updateSession(
      { ...running, status: 'paused' },
      { status: 'running' },
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BlockConflictError);
    expect((error as BlockConflictError).reason).toBe('another-running');
    expect((error as Error).message).toMatch(/Un autre bloc est déjà en cours/);
  });
});

describe('insertSession', () => {
  it('reports a session already created (double tap, other device) as a conflict', async () => {
    db.result = {
      data: null,
      error: { code: '23505', message: 'duplicate key', details: 'Key (user_id, item_id, day)' },
    };
    await expect(insertSession('bloc', '2026-12-01', { status: 'running' })).rejects.toMatchObject({
      reason: 'changed',
    });
  });

  it('passes other errors through', async () => {
    db.result = { data: null, error: { code: '', message: 'TypeError: Failed to fetch' } };
    await expect(insertSession('bloc', '2026-12-01', { status: 'running' })).rejects.toMatchObject({
      message: 'TypeError: Failed to fetch',
    });
  });
});
