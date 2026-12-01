import { supabase } from '@/shared/lib/supabase';
import type { TablesUpdate } from '@/types/database';
import type { Item } from './domain';

export type ItemFields = Pick<
  TablesUpdate<'items'>,
  'label' | 'type' | 'duration_min' | 'note_fields'
>;

/** Every item of the user, archived ones included (filtered on the client). */
export async function fetchItems(): Promise<Item[]> {
  const { data, error } = await supabase.from('items').select('*').order('label');
  if (error) throw error;
  return data;
}

export async function createItem(fields: ItemFields & { label: string }): Promise<Item> {
  const { data, error } = await supabase.from('items').insert(fields).select().single();
  if (error) throw error;
  return data;
}

export async function updateItem(id: string, fields: ItemFields): Promise<Item> {
  const { data, error } = await supabase
    .from('items')
    .update(fields)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Archiving hides the item from the library and from Today, but keeps its history and profile links. */
export async function setItemArchived(id: string, archived: boolean): Promise<Item> {
  const { data, error } = await supabase
    .from('items')
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Permanent deletion. Only for items without history (checked by the caller with `fetchItemUsage`). */
export async function deleteItem(id: string): Promise<undefined> {
  const { error } = await supabase.from('items').delete().eq('id', id);
  if (error) throw error;
  return undefined;
}

export interface ItemUsage {
  /** The item was checked or run at least once: it cannot be deleted nor change type. */
  hasHistory: boolean;
  /** Names of the day profiles that use it. */
  profileNames: string[];
}

export async function fetchItemUsage(id: string): Promise<ItemUsage> {
  const [checks, sessions, links] = await Promise.all([
    supabase.from('item_checks').select('id', { count: 'exact', head: true }).eq('item_id', id),
    supabase.from('block_sessions').select('id', { count: 'exact', head: true }).eq('item_id', id),
    supabase.from('profile_items').select('profile_id').eq('item_id', id),
  ]);
  if (checks.error) throw checks.error;
  if (sessions.error) throw sessions.error;
  if (links.error) throw links.error;

  const profileIds = links.data.map((link) => link.profile_id);
  let profileNames: string[] = [];
  if (profileIds.length > 0) {
    const { data, error } = await supabase
      .from('day_profiles')
      .select('name')
      .in('id', profileIds)
      .order('position');
    if (error) throw error;
    profileNames = data.map((profile) => profile.name);
  }

  return { hasHistory: (checks.count ?? 0) + (sessions.count ?? 0) > 0, profileNames };
}
