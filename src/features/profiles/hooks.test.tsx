import { act, renderHook, waitFor } from '@testing-library/react';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import type { ProfileItem, WeekScheduleRow } from './domain';
import { profileKeys, useMoveProfileItem, useRemoveProfileItem, useSetWeekdays } from './hooks';

const api = vi.hoisted(() => ({
  fetchProfiles: vi.fn(async () => []),
  fetchProfileItems: vi.fn(async () => []),
  fetchWeekSchedule: vi.fn(async () => []),
  createProfile: vi.fn(),
  updateProfile: vi.fn(),
  deleteProfile: vi.fn(),
  addProfileItem: vi.fn(),
  updateProfileItem: vi.fn(),
  updateProfileItemPositions: vi.fn(),
  removeProfileItem: vi.fn(),
  setWeekdays: vi.fn(),
}));
vi.mock('./api', () => api);

const link = (id: string, position: number): ProfileItem => ({
  id,
  position,
  profile_id: 'p',
  item_id: `item-${id}`,
  level: 'bonus',
  cue: null,
  user_id: 'u',
  created_at: '2026-12-01T10:00:00Z',
});

function setup() {
  const client = createTestQueryClient();
  client.setQueryData(profileKeys.links, [link('a', 10), link('b', 20)]);
  client.setQueryData<WeekScheduleRow[]>(profileKeys.week, [
    { weekday: 1, profile_id: 'p', user_id: 'u' },
  ]);
  // Refetches after the mutation fail too, so the cache shows the rolled-back state.
  api.fetchProfileItems.mockRejectedValue(new TypeError('Failed to fetch'));
  api.fetchWeekSchedule.mockRejectedValue(new TypeError('Failed to fetch'));
  return { client, wrapper: createWrapper(client) };
}

beforeEach(() => vi.clearAllMocks());

describe('optimistic profile mutations', () => {
  it('moves an item at once, and rolls back when saving fails', async () => {
    const { client, wrapper } = setup();
    let fail!: (error: unknown) => void;
    api.updateProfileItemPositions.mockReturnValue(new Promise((_, reject) => (fail = reject)));
    const { result } = renderHook(() => useMoveProfileItem(), { wrapper });

    act(() => result.current.mutate([{ id: 'b', position: 5 }]));
    await waitFor(() =>
      expect(client.getQueryData<ProfileItem[]>(profileKeys.links)?.[1]?.position).toBe(5),
    );
    fail(new TypeError('Failed to fetch'));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(client.getQueryData<ProfileItem[]>(profileKeys.links)?.[1]?.position).toBe(20);
  });

  it('removes a link at once, and puts it back when it fails', async () => {
    const { client, wrapper } = setup();
    api.removeProfileItem.mockRejectedValue(new TypeError('Failed to fetch'));
    const { result } = renderHook(() => useRemoveProfileItem(), { wrapper });
    act(() => result.current.mutate('a'));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(client.getQueryData<ProfileItem[]>(profileKeys.links)?.map((l) => l.id)).toEqual([
      'a',
      'b',
    ]);
  });

  it('assigns weekdays at once', async () => {
    const { client, wrapper } = setup();
    api.setWeekdays.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useSetWeekdays(), { wrapper });
    act(() => result.current.mutate({ weekdays: [1, 2], profileId: 'q' }));
    await waitFor(() =>
      expect(client.getQueryData<WeekScheduleRow[]>(profileKeys.week)).toEqual([
        { weekday: 1, profile_id: 'q', user_id: 'u' },
        { weekday: 2, profile_id: 'q', user_id: 'u' },
      ]),
    );
  });

  it('sets a weekday to none at once', async () => {
    const { client, wrapper } = setup();
    api.setWeekdays.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useSetWeekdays(), { wrapper });
    act(() => result.current.mutate({ weekdays: [1], profileId: null }));
    await waitFor(() => expect(client.getQueryData(profileKeys.week)).toEqual([]));
  });
});
