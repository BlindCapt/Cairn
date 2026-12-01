import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useItems } from '@/features/items';
import { useProfileItems, useProfiles, useWeekSchedule } from '@/features/profiles';
import { noteToJson, type Note } from '@/shared/lib/notes';
import {
  checkItem,
  fetchBlockSessions,
  fetchChecks,
  fetchOverrides,
  uncheckItem,
  updateCheckNote,
} from './api';
import { buildTodayView, type ItemCheck, type TodayView } from './domain';

export const todayKeys = {
  all: ['today'] as const,
  overrides: (day: string) => ['today', 'overrides', day] as const,
  checks: (day: string) => ['today', 'checks', day] as const,
  sessions: (day: string) => ['today', 'sessions', day] as const,
};

/** Today's view and its loading / error state. */
export function useTodayView(day: string) {
  const queries = [
    useProfiles(),
    useProfileItems(),
    useWeekSchedule(),
    useItems(),
    useQuery({ queryKey: todayKeys.overrides(day), queryFn: () => fetchOverrides(day) }),
    useQuery({ queryKey: todayKeys.checks(day), queryFn: () => fetchChecks(day) }),
    useQuery({ queryKey: todayKeys.sessions(day), queryFn: () => fetchBlockSessions(day) }),
  ] as const;
  const [profiles, links, week, items, overrides, checks, sessions] = queries;

  const error = queries.find((query) => query.isError)?.error ?? null;
  let view: TodayView | null = null;
  if (
    profiles.data &&
    links.data &&
    week.data &&
    items.data &&
    overrides.data &&
    checks.data &&
    sessions.data
  ) {
    view = buildTodayView({
      day,
      profiles: profiles.data,
      links: links.data,
      week: week.data,
      itemsById: new Map(items.data.map((item) => [item.id, item])),
      overrides: overrides.data,
      checks: checks.data,
      sessions: sessions.data,
    });
  }

  return {
    view,
    error,
    isPending: view === null && error === null,
    isRefetching: queries.some((query) => query.isFetching),
    refetch: () => queries.forEach((query) => void query.refetch()),
  };
}

type ChecksSnapshot = { previous: ItemCheck[] | undefined };

/** Optimistic changes to today's checks: rolled back on failure, then reloaded. */
function useCheckMutation<TVariables>(
  day: string,
  mutationFn: (variables: TVariables) => Promise<undefined>,
  update: (checks: ItemCheck[], variables: TVariables) => ItemCheck[],
) {
  const client = useQueryClient();
  const key = todayKeys.checks(day);
  return useMutation<undefined, unknown, TVariables, ChecksSnapshot>({
    mutationFn,
    onMutate: async (variables) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<ItemCheck[]>(key);
      client.setQueryData<ItemCheck[]>(key, (checks) => update(checks ?? [], variables));
      return { previous };
    },
    onError: (_error, _variables, context) => client.setQueryData(key, context?.previous),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}

export function useCheckItem(day: string) {
  return useCheckMutation<{ itemId: string; note: Note | null }>(
    day,
    ({ itemId, note }) => checkItem(itemId, day, note),
    (checks, { itemId, note }) =>
      checks.some((c) => c.item_id === itemId)
        ? checks
        : [
            ...checks,
            {
              id: `pending-${itemId}`,
              user_id: '',
              item_id: itemId,
              day,
              note: note ? noteToJson(note) : null,
              checked_at: new Date().toISOString(),
            },
          ],
  );
}

export function useUncheckItem(day: string) {
  return useCheckMutation<string>(
    day,
    (itemId) => uncheckItem(itemId, day),
    (checks, itemId) => checks.filter((c) => c.item_id !== itemId),
  );
}

export function useUpdateCheckNote(day: string) {
  return useCheckMutation<{ itemId: string; note: Note | null }>(
    day,
    ({ itemId, note }) => updateCheckNote(itemId, day, note),
    (checks, { itemId, note }) =>
      checks.map((c) =>
        c.item_id === itemId ? { ...c, note: note ? noteToJson(note) : null } : c,
      ),
  );
}
