import { fetchItemUsage } from './api';

type Result = { data?: unknown; count?: number | null; error: unknown };

const tables = vi.hoisted(() => ({ results: {} as Record<string, Result> }));

vi.mock('@/shared/lib/supabase', () => {
  // A chainable stand-in for the query builder: every method returns the builder,
  // and awaiting it gives the result configured for the table.
  function builder(table: string) {
    const chain: Record<string, unknown> = {};
    for (const method of ['select', 'eq', 'in', 'order']) chain[method] = () => chain;
    chain.then = (resolve: (value: Result) => unknown) =>
      Promise.resolve(tables.results[table] ?? { data: [], error: null }).then(resolve);
    return chain;
  }
  return { supabase: { from: (table: string) => builder(table) } };
});

describe('fetchItemUsage', () => {
  beforeEach(() => {
    tables.results = {
      item_checks: { count: 0, error: null },
      block_sessions: { count: 0, error: null },
      profile_items: { data: [], error: null },
      day_profiles: { data: [], error: null },
    };
  });

  it('reports no history and no profile for an unused item', async () => {
    expect(await fetchItemUsage('item-1')).toEqual({ hasHistory: false, profileNames: [] });
  });

  it('reports history when the item was checked', async () => {
    tables.results.item_checks = { count: 3, error: null };
    expect((await fetchItemUsage('item-1')).hasHistory).toBe(true);
  });

  it('reports history when the block was run', async () => {
    tables.results.block_sessions = { count: 1, error: null };
    expect((await fetchItemUsage('item-1')).hasHistory).toBe(true);
  });

  it('lists the profiles that use the item', async () => {
    tables.results.profile_items = {
      data: [{ profile_id: 'p1' }, { profile_id: 'p2' }],
      error: null,
    };
    tables.results.day_profiles = {
      data: [{ name: 'Semaine' }, { name: 'Week-end' }],
      error: null,
    };
    expect((await fetchItemUsage('item-1')).profileNames).toEqual(['Semaine', 'Week-end']);
  });

  it('fails when a query fails', async () => {
    tables.results.block_sessions = { count: null, error: { code: 'XX000', message: 'boom' } };
    await expect(fetchItemUsage('item-1')).rejects.toMatchObject({ code: 'XX000' });
  });
});
