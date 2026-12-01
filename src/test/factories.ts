import type { Tables } from '@/types/database';

/** Test data builders. */
export function makeItem(overrides: Partial<Tables<'items'>> = {}): Tables<'items'> {
  return {
    id: 'item-1',
    user_id: 'user-1',
    label: 'Sport',
    type: 'task',
    duration_min: null,
    note_fields: [],
    archived_at: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

export function makeProfile(
  overrides: Partial<Tables<'day_profiles'>> = {},
): Tables<'day_profiles'> {
  return {
    id: 'profile-1',
    user_id: 'user-1',
    name: 'Semaine',
    color: '#2F6F5E',
    position: 10,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

export function makeLink(
  overrides: Partial<Tables<'profile_items'>> = {},
): Tables<'profile_items'> {
  return {
    id: 'link-1',
    user_id: 'user-1',
    profile_id: 'profile-1',
    item_id: 'item-1',
    level: 'bonus',
    position: 10,
    cue: null,
    created_at: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}
