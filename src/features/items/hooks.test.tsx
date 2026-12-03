import { act, renderHook, waitFor } from '@testing-library/react';
import { makeItem } from '@/test/factories';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import { itemKeys, useDeleteItem, useSetItemArchived } from './hooks';
import type { Item } from './domain';

const api = vi.hoisted(() => ({
  fetchItems: vi.fn(),
  fetchItemUsage: vi.fn(),
  createItem: vi.fn(),
  updateItem: vi.fn(),
  setItemArchived: vi.fn(),
  deleteItem: vi.fn(),
}));
vi.mock('./api', () => api);

function setup() {
  const client = createTestQueryClient();
  const items = [makeItem({ id: 'a', label: 'A' }), makeItem({ id: 'b', label: 'B' })];
  client.setQueryData(itemKeys.list, items);
  api.fetchItems.mockResolvedValue(items);
  return { client, wrapper: createWrapper(client), items };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useSetItemArchived', () => {
  beforeEach(() => vi.clearAllMocks());

  it('archives at once (optimistic), before the server answers', async () => {
    const { client, wrapper } = setup();
    const pending = deferred<Item>();
    api.setItemArchived.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useSetItemArchived(), { wrapper });

    act(() => result.current.mutate({ id: 'a', archived: true }));
    await waitFor(() =>
      expect(client.getQueryData<Item[]>(itemKeys.list)?.[0]?.archived_at).not.toBeNull(),
    );
    pending.resolve(makeItem({ id: 'a', archived_at: '2026-12-01T12:00:00Z' }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('rolls back when the server refuses', async () => {
    const { client, wrapper } = setup();
    api.setItemArchived.mockRejectedValue(new TypeError('Failed to fetch'));
    api.fetchItems.mockRejectedValue(new TypeError('Failed to fetch'));
    const { result } = renderHook(() => useSetItemArchived(), { wrapper });

    act(() => result.current.mutate({ id: 'a', archived: true }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(client.getQueryData<Item[]>(itemKeys.list)?.[0]?.archived_at).toBeNull();
  });
});

describe('useDeleteItem', () => {
  beforeEach(() => vi.clearAllMocks());

  it('removes at once and puts the item back when the deletion fails', async () => {
    const { client, wrapper } = setup();
    const pending = deferred<undefined>();
    api.deleteItem.mockReturnValue(pending.promise);
    api.fetchItems.mockRejectedValue(new TypeError('Failed to fetch'));
    const { result } = renderHook(() => useDeleteItem(), { wrapper });

    act(() => result.current.mutate('a'));
    await waitFor(() =>
      expect(client.getQueryData<Item[]>(itemKeys.list)?.map((i) => i.id)).toEqual(['b']),
    );
    pending.reject(new TypeError('Failed to fetch'));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(client.getQueryData<Item[]>(itemKeys.list)?.map((i) => i.id)).toEqual(['a', 'b']);
  });
});
