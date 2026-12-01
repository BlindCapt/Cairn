import { act, renderHook, waitFor } from '@testing-library/react';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import type { ItemCheck } from './domain';
import { todayKeys, useCheckItem, useUncheckItem } from './hooks';

const api = vi.hoisted(() => ({
  fetchOverrides: vi.fn(async () => []),
  fetchChecks: vi.fn(),
  fetchBlockSessions: vi.fn(async () => []),
  checkItem: vi.fn(),
  uncheckItem: vi.fn(),
  updateCheckNote: vi.fn(),
}));
vi.mock('./api', () => api);

const day = '2026-12-01';

function setup(initial: ItemCheck[] = []) {
  const client = createTestQueryClient();
  client.setQueryData(todayKeys.checks(day), initial);
  return { client, wrapper: createWrapper(client) };
}

const checks = (client: ReturnType<typeof createTestQueryClient>) =>
  client.getQueryData<ItemCheck[]>(todayKeys.checks(day)) ?? [];

beforeEach(() => vi.clearAllMocks());

describe('useCheckItem', () => {
  it('checks at once, before the server answers', async () => {
    const { client, wrapper } = setup();
    api.checkItem.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useCheckItem(day), { wrapper });
    act(() => result.current.mutate({ itemId: 'i1', note: null }));
    await waitFor(() => expect(checks(client).map((c) => c.item_id)).toEqual(['i1']));
  });

  it('rolls back when the server refuses', async () => {
    const { client, wrapper } = setup();
    api.checkItem.mockRejectedValue(new TypeError('Failed to fetch'));
    api.fetchChecks.mockRejectedValue(new TypeError('Failed to fetch'));
    const { result } = renderHook(() => useCheckItem(day), { wrapper });
    act(() => result.current.mutate({ itemId: 'i1', note: null }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(checks(client)).toEqual([]);
  });

  it('marks the day’s checks for reload after a success', async () => {
    const { client, wrapper } = setup();
    api.checkItem.mockResolvedValue(undefined);
    const { result } = renderHook(() => useCheckItem(day), { wrapper });
    act(() => result.current.mutate({ itemId: 'i1', note: null }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    await waitFor(() =>
      expect(client.getQueryState(todayKeys.checks(day))?.isInvalidated).toBe(true),
    );
  });
});

describe('useUncheckItem', () => {
  it('puts the check back when unchecking fails', async () => {
    const existing: ItemCheck = {
      id: 'c1',
      user_id: 'u',
      item_id: 'i1',
      day,
      note: [{ label: 'A', value: 'b' }],
      checked_at: '2026-12-01T09:00:00Z',
    };
    const { client, wrapper } = setup([existing]);
    api.uncheckItem.mockRejectedValue(new TypeError('Failed to fetch'));
    api.fetchChecks.mockRejectedValue(new TypeError('Failed to fetch'));
    const { result } = renderHook(() => useUncheckItem(day), { wrapper });
    act(() => result.current.mutate('i1'));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(checks(client)).toEqual([existing]);
  });
});
