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
