import { supabase } from '@/shared/lib/supabase';
import type { TablesInsert, TablesUpdate } from '@/types/database';
import type { DayProfile, PositionUpdate, ProfileItem, WeekScheduleRow } from './domain';

// ---------------------------------------------------------------------------
// Profiles
// ---------------------------------------------------------------------------

export async function fetchProfiles(): Promise<DayProfile[]> {
  const { data, error } = await supabase
    .from('day_profiles')
    .select('*')
    .order('position')
    .order('created_at');
  if (error) throw error;
  return data;
}

export async function createProfile(
  fields: Pick<TablesInsert<'day_profiles'>, 'name' | 'color' | 'position'>,
): Promise<DayProfile> {
  const { data, error } = await supabase.from('day_profiles').insert(fields).select().single();
  if (error) throw error;
  return data;
}

export async function updateProfile(
  id: string,
  fields: Pick<TablesUpdate<'day_profiles'>, 'name' | 'color'>,
): Promise<DayProfile> {
  const { data, error } = await supabase
    .from('day_profiles')
    .update(fields)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Deletes the profile; its item links and week schedule days go with it (cascade). */
export async function deleteProfile(id: string): Promise<undefined> {
  const { error } = await supabase.from('day_profiles').delete().eq('id', id);
  if (error) throw error;
  return undefined;
}

// ---------------------------------------------------------------------------
// Profile ↔ item links
// ---------------------------------------------------------------------------

/** Every link of the user (a few dozen rows at most): grouped by profile on the client. */
export async function fetchProfileItems(): Promise<ProfileItem[]> {
  const { data, error } = await supabase
    .from('profile_items')
    .select('*')
    .order('position')
    .order('created_at');
  if (error) throw error;
  return data;
}

export async function addProfileItem(
  fields: Pick<
    TablesInsert<'profile_items'>,
    'profile_id' | 'item_id' | 'level' | 'position' | 'cue'
  >,
): Promise<ProfileItem> {
  const { data, error } = await supabase.from('profile_items').insert(fields).select().single();
  if (error) throw error;
  return data;
}

export async function updateProfileItem(
  id: string,
  fields: Pick<TablesUpdate<'profile_items'>, 'level' | 'cue'>,
): Promise<ProfileItem> {
  const { data, error } = await supabase
    .from('profile_items')
    .update(fields)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Saves new positions (one update per moved row; usually a single one). */
export async function updateProfileItemPositions(
  updates: readonly PositionUpdate[],
): Promise<undefined> {
  const results = await Promise.all(
    updates.map(({ id, position }) =>
      supabase.from('profile_items').update({ position }).eq('id', id),
    ),
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) throw failed.error;
  return undefined;
}

/** Removes an item from a profile; the item and its history are untouched. */
export async function removeProfileItem(id: string): Promise<undefined> {
  const { error } = await supabase.from('profile_items').delete().eq('id', id);
  if (error) throw error;
  return undefined;
}

// ---------------------------------------------------------------------------
// Week schedule
// ---------------------------------------------------------------------------

export async function fetchWeekSchedule(): Promise<WeekScheduleRow[]> {
  const { data, error } = await supabase.from('week_schedule').select('*').order('weekday');
  if (error) throw error;
  return data;
}

/** Assigns a profile to the given weekdays (ISO, 1 = Monday), or none (`null`). */
export async function setWeekdays(
  weekdays: readonly number[],
  profileId: string | null,
): Promise<undefined> {
  if (profileId === null) {
    const { error } = await supabase
      .from('week_schedule')
      .delete()
      .in('weekday', [...weekdays]);
    if (error) throw error;
    return undefined;
  }
  const { error } = await supabase.from('week_schedule').upsert(
    weekdays.map((weekday) => ({ weekday, profile_id: profileId })),
    // user_id comes from its default (auth.uid()) before the conflict check.
    { onConflict: 'user_id,weekday' },
  );
  if (error) throw error;
  return undefined;
}
