import { checkItem } from './api';

const result = vi.hoisted(() => ({ current: { error: null as unknown } }));
vi.mock('@/shared/lib/supabase', () => ({
  supabase: {
    from: () => ({ insert: async () => result.current }),
  },
}));

describe('checkItem', () => {
  it('succeeds', async () => {
    result.current = { error: null };
    await expect(checkItem('i', '2026-12-01', null)).resolves.toBeUndefined();
  });

  it('treats "already checked" (unique violation, e.g. another device) as success', async () => {
    result.current = { error: { code: '23505', message: 'duplicate key' } };
    await expect(checkItem('i', '2026-12-01', null)).resolves.toBeUndefined();
  });

  it('fails on other errors', async () => {
    result.current = { error: { code: '', message: 'TypeError: Failed to fetch' } };
    await expect(checkItem('i', '2026-12-01', null)).rejects.toMatchObject({
      message: 'TypeError: Failed to fetch',
    });
  });
});
