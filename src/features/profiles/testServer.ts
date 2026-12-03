/**
 * In-memory stand-in for the profiles and items data layers, for component tests.
 * Usage: `vi.mock('./api', () => profilesApi)` and `vi.mock('@/features/items/api', () => itemsApi)`
 * with the objects from `vi.hoisted(createApis)`, then `serve(apis, data)`.
 */
import { vi } from 'vitest';
import type { Tables } from '@/types/database';

type Item = Tables<'items'>;
type Profile = Tables<'day_profiles'>;
type Link = Tables<'profile_items'>;
type Week = Tables<'week_schedule'>;

export function createApis() {
  return {
    profilesApi: {
      fetchProfiles: vi.fn(),
      fetchProfileItems: vi.fn(),
      fetchWeekSchedule: vi.fn(),
      createProfile: vi.fn(),
      updateProfile: vi.fn(),
      deleteProfile: vi.fn(),
      addProfileItem: vi.fn(),
      updateProfileItem: vi.fn(),
      updateProfileItemPositions: vi.fn(),
      removeProfileItem: vi.fn(),
      setWeekdays: vi.fn(),
    },
    itemsApi: {
      fetchItems: vi.fn(),
      fetchItemUsage: vi.fn(),
      createItem: vi.fn(),
      updateItem: vi.fn(),
      setItemArchived: vi.fn(),
      deleteItem: vi.fn(),
    },
  };
}

export interface ServerData {
  items?: Item[];
  profiles?: Profile[];
  links?: Link[];
  week?: Week[];
}

let counter = 0;
const newId = (prefix: string) => `${prefix}-${(counter += 1)}`;

export function serve(apis: ReturnType<typeof createApis>, initial: ServerData = {}) {
  const db = {
    items: [...(initial.items ?? [])],
    profiles: [...(initial.profiles ?? [])],
    links: [...(initial.links ?? [])],
    week: [...(initial.week ?? [])],
  };
  const { profilesApi: p, itemsApi: i } = apis;
  const now = '2026-12-01T12:00:00Z';

  i.fetchItems.mockImplementation(async () => [...db.items]);
  i.fetchItemUsage.mockResolvedValue({ hasHistory: false, profileNames: [] });
  i.createItem.mockImplementation(async (fields: Partial<Item>) => {
    const item = {
      id: newId('item'),
      user_id: 'user-1',
      archived_at: null,
      created_at: now,
      updated_at: now,
      duration_min: null,
      note_fields: [],
      type: 'task',
      label: '',
      ...fields,
    } as Item;
    db.items.push(item);
    return item;
  });
  i.updateItem.mockImplementation(async (id: string, fields: Partial<Item>) => {
    db.items = db.items.map((item) => (item.id === id ? { ...item, ...fields } : item));
    return db.items.find((item) => item.id === id);
  });

  p.fetchProfiles.mockImplementation(async () => [...db.profiles]);
  p.fetchProfileItems.mockImplementation(async () => [...db.links]);
  p.fetchWeekSchedule.mockImplementation(async () => [...db.week]);
  p.createProfile.mockImplementation(async (fields: Partial<Profile>) => {
    const profile = {
      id: newId('profile'),
      user_id: 'user-1',
      color: '#2F6F5E',
      position: 10,
      name: '',
      created_at: now,
      updated_at: now,
      ...fields,
    } as Profile;
    db.profiles.push(profile);
    return profile;
  });
  p.updateProfile.mockImplementation(async (id: string, fields: Partial<Profile>) => {
    db.profiles = db.profiles.map((x) => (x.id === id ? { ...x, ...fields } : x));
    return db.profiles.find((x) => x.id === id);
  });
  p.deleteProfile.mockImplementation(async (id: string) => {
    db.profiles = db.profiles.filter((x) => x.id !== id);
    db.links = db.links.filter((link) => link.profile_id !== id);
    db.week = db.week.filter((row) => row.profile_id !== id);
  });
  p.addProfileItem.mockImplementation(async (fields: Partial<Link>) => {
    const link = {
      id: newId('link'),
      user_id: 'user-1',
      created_at: now,
      cue: null,
      ...fields,
    } as Link;
    db.links.push(link);
    return link;
  });
  p.updateProfileItem.mockImplementation(async (id: string, fields: Partial<Link>) => {
    db.links = db.links.map((link) => (link.id === id ? { ...link, ...fields } : link));
    return db.links.find((link) => link.id === id);
  });
  p.updateProfileItemPositions.mockImplementation(
    async (updates: { id: string; position: number }[]) => {
      for (const { id, position } of updates) {
        db.links = db.links.map((link) => (link.id === id ? { ...link, position } : link));
      }
    },
  );
  p.removeProfileItem.mockImplementation(async (id: string) => {
    db.links = db.links.filter((link) => link.id !== id);
  });
  p.setWeekdays.mockImplementation(async (weekdays: number[], profileId: string | null) => {
    db.week = db.week.filter((row) => !weekdays.includes(row.weekday));
    if (profileId) {
      db.week.push(
        ...weekdays.map((weekday) => ({ weekday, profile_id: profileId, user_id: 'user-1' })),
      );
    }
  });

  return db;
}
