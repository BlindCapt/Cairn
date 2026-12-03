import { useItems, type Item } from '@/features/items';
import type { DayProfile, ProfileItem, WeekScheduleRow } from './domain';
import { useProfileItems, useProfiles, useWeekSchedule } from './hooks';

export interface ProfilesData {
  profiles: DayProfile[];
  links: ProfileItem[];
  week: WeekScheduleRow[];
  items: Item[];
  itemsById: Map<string, Item>;
}

/** Everything the profile screens need, with one loading / error state. */
export function useProfilesData() {
  const profiles = useProfiles();
  const links = useProfileItems();
  const week = useWeekSchedule();
  const items = useItems();
  const queries = [profiles, links, week, items];

  const error = queries.find((query) => query.isError)?.error ?? null;
  const data: ProfilesData | null =
    profiles.data && links.data && week.data && items.data
      ? {
          profiles: profiles.data,
          links: links.data,
          week: week.data,
          items: items.data,
          itemsById: new Map(items.data.map((item) => [item.id, item])),
        }
      : null;

  return {
    data,
    error,
    isPending: data === null && error === null,
    isRefetching: queries.some((query) => query.isFetching),
    refetch: () => queries.forEach((query) => void query.refetch()),
  };
}
