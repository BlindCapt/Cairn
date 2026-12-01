import { act, renderHook, waitFor } from '@testing-library/react';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import { archivePatch, restorePatch, type Capture } from './domain';
import { captureKeys, useCreateCapture, useUpdateCapture } from './hooks';

const api = vi.hoisted(() => ({
  returnOverdueCaptures: vi.fn(),
  fetchCaptures: vi.fn(),
  createCapture: vi.fn(),
  updateCapture: vi.fn(),
  deleteCapture: vi.fn(),
}));
vi.mock('./api', () => api);

const day = '2026-12-01';
const row: Capture = {
  id: 'c1',
  user_id: 'u',
  text: 'Croquettes',
  status: 'inbox',
  planned_date: null,
  returned: false,
  original_date: null,
  done_at: null,
  created_at: '2026-12-01T08:00:00Z',
  updated_at: '2026-12-01T08:00:00Z',
};

function setup(rows: Capture[]) {
  const client = createTestQueryClient();
  client.setQueryData(captureKeys.list(day), rows);
  api.fetchCaptures.mockRejectedValue(new TypeError('Failed to fetch'));
  return { client, wrapper: createWrapper(client) };
}
const cached = (client: ReturnType<typeof createTestQueryClient>) =>
  client.getQueryData<Capture[]>(captureKeys.list(day)) ?? [];

beforeEach(() => vi.clearAllMocks());

describe('useUpdateCapture', () => {
  it('archives at once and rolls back on failure', async () => {
    const { client, wrapper } = setup([row]);
    api.updateCapture.mockRejectedValue(new TypeError('Failed to fetch'));
    const { result } = renderHook(() => useUpdateCapture(day), { wrapper });
    act(() => result.current.mutate({ capture: row, patch: archivePatch() }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(cached(client)[0]?.status).toBe('inbox');
  });

  it('brings back a row the list no longer holds (undo of Traité after a reload)', async () => {
    const { client, wrapper } = setup([]);
    api.updateCapture.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useUpdateCapture(day), { wrapper });
    act(() =>
      result.current.mutate({ capture: { ...row, status: 'archived' }, patch: restorePatch(row) }),
    );
    await waitFor(() => expect(cached(client)).toMatchObject([{ id: 'c1', status: 'inbox' }]));
  });
});

describe('useCreateCapture', () => {
  it('adds the created capture to the list', async () => {
    const { client, wrapper } = setup([]);
    api.createCapture.mockResolvedValue(row);
    const { result } = renderHook(() => useCreateCapture(day), { wrapper });
    await act(() => result.current.mutateAsync('Croquettes'));
    expect(cached(client)).toEqual([row]);
  });

  it('fails without touching the list (the caller keeps the text)', async () => {
    const { client, wrapper } = setup([]);
    api.createCapture.mockRejectedValue(new TypeError('Failed to fetch'));
    const { result } = renderHook(() => useCreateCapture(day), { wrapper });
    await act(() => result.current.mutateAsync('Croquettes').catch(() => undefined));
    expect(cached(client)).toEqual([]);
  });
});
