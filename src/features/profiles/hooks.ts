import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import {
  addProfileItem,
  createProfile,
  deleteProfile,
  fetchProfileItems,
  fetchProfiles,
  fetchWeekSchedule,
  removeProfileItem,
  setWeekdays,
  updateProfile,
  updateProfileItem,
  updateProfileItemPositions,
} from './api';
import {
  applyPositions,
  type PositionUpdate,
  type ProfileItem,
  type WeekScheduleRow,
} from './domain';

export const profileKeys = {
  all: ['profiles'] as const,
  list: ['profiles', 'list'] as const,
  links: ['profiles', 'links'] as const,
  week: ['profiles', 'week'] as const,
};

export function useProfiles() {
  return useQuery({ queryKey: profileKeys.list, queryFn: fetchProfiles });
}

export function useProfileItems() {
  return useQuery({ queryKey: profileKeys.links, queryFn: fetchProfileItems });
}

export function useWeekSchedule() {
  return useQuery({ queryKey: profileKeys.week, queryFn: fetchWeekSchedule });
}

/** Profiles feed Today (lot 4): after a change, every query is refreshed. */
function useRefreshEverything() {
  const client = useQueryClient();
  return () => client.invalidateQueries();
}

/**
 * Optimistic update of one cached list, rolled back on failure, then everything is refreshed.
 */
function useOptimisticMutation<TVariables, TData, TRow>(
  queryKey: QueryKey,
  mutationFn: (variables: TVariables) => Promise<TData>,
  update: (rows: TRow[], variables: TVariables) => TRow[],
) {
  const client = useQueryClient();
  const refresh = useRefreshEverything();
  return useMutation<TData, unknown, TVariables, { previous: TRow[] | undefined }>({
    mutationFn,
    onMutate: async (variables) => {
      await client.cancelQueries({ queryKey });
      const previous = client.getQueryData<TRow[]>(queryKey);
      client.setQueryData<TRow[]>(queryKey, (rows) => (rows ? update(rows, variables) : rows));
      return { previous };
    },
    onError: (_error, _variables, context) => client.setQueryData(queryKey, context?.previous),
    onSettled: () => refresh(),
  });
}

// ---------------------------------------------------------------------------
// Profiles
// ---------------------------------------------------------------------------

export function useCreateProfile() {
  const refresh = useRefreshEverything();
  return useMutation({ mutationFn: createProfile, onSuccess: () => refresh() });
}

export function useUpdateProfile() {
  const refresh = useRefreshEverything();
  return useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: Parameters<typeof updateProfile>[1] }) =>
      updateProfile(id, fields),
    onSuccess: () => refresh(),
  });
}

export function useDeleteProfile() {
  const refresh = useRefreshEverything();
  return useMutation({ mutationFn: deleteProfile, onSuccess: () => refresh() });
}

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

export function useAddProfileItem() {
  const client = useQueryClient();
  const refresh = useRefreshEverything();
  return useMutation({
    mutationFn: addProfileItem,
    onSuccess: (link) => {
      client.setQueryData<ProfileItem[]>(profileKeys.links, (links) => [...(links ?? []), link]);
      void refresh();
    },
  });
}

export function useUpdateProfileItem() {
  return useOptimisticMutation<
    { id: string; fields: Parameters<typeof updateProfileItem>[1] },
    ProfileItem,
    ProfileItem
  >(
    profileKeys.links,
    ({ id, fields }) => updateProfileItem(id, fields),
    (links, { id, fields }) =>
      links.map((link) => (link.id === id ? { ...link, ...fields } : link)),
  );
}

export function useMoveProfileItem() {
  return useOptimisticMutation<readonly PositionUpdate[], undefined, ProfileItem>(
    profileKeys.links,
    updateProfileItemPositions,
    (links, updates) => applyPositions(links, updates),
  );
}

export function useRemoveProfileItem() {
  return useOptimisticMutation<string, undefined, ProfileItem>(
    profileKeys.links,
    removeProfileItem,
    (links, id) => links.filter((link) => link.id !== id),
  );
}

// ---------------------------------------------------------------------------
// Week schedule
// ---------------------------------------------------------------------------

export function useSetWeekdays() {
  return useOptimisticMutation<
    { weekdays: readonly number[]; profileId: string | null },
    undefined,
    WeekScheduleRow
  >(
    profileKeys.week,
    ({ weekdays, profileId }) => setWeekdays(weekdays, profileId),
    (rows, { weekdays, profileId }) => {
      const kept = rows.filter((row) => !weekdays.includes(row.weekday));
      if (profileId === null) return kept;
      const userId = rows[0]?.user_id ?? '';
      return [
        ...kept,
        ...weekdays.map((weekday) => ({ weekday, profile_id: profileId, user_id: userId })),
      ].sort((a, b) => a.weekday - b.weekday);
    },
  );
}
