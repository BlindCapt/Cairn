/**
 * Day profile rules (pure functions, no React, no Supabase).
 * See docs/mvp-plan.md §5.5 (ordering), §6.1 (profile of the day) and Lot 3.
 */
import { isoWeekday } from '@/shared/lib/dates';
import { plural } from '@/shared/lib/plural';
import type { Tables } from '@/types/database';

export type DayProfile = Tables<'day_profiles'>;
export type ProfileItem = Tables<'profile_items'>;
export type WeekScheduleRow = Tables<'week_schedule'>;
export type ProfileOverride = Tables<'profile_overrides'>;
export type ItemLevel = ProfileItem['level'];

export const PROFILE_NAME_MAX = 80;
export const CUE_MAX = 80;

// ---------------------------------------------------------------------------
// Ordering: spaced integer positions (10, 20, 30…)
// ---------------------------------------------------------------------------

export const POSITION_STEP = 10;

export interface Positioned {
  id: string;
  position: number;
}

export interface PositionUpdate {
  id: string;
  position: number;
}

/** Sorted by position (ties: keeps the given order). */
export function sortByPosition<T extends Positioned>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => a.position - b.position);
}

/** Position for a new element at the end of the list. */
export function nextPosition(list: readonly Positioned[]): number {
  if (list.length === 0) return POSITION_STEP;
  return Math.max(...list.map((element) => element.position)) + POSITION_STEP;
}

/** 10, 20, 30… for the given order; returns only the elements whose position changes. */
export function renumber(ordered: readonly Positioned[]): PositionUpdate[] {
  return ordered
    .map((element, index) => ({ id: element.id, position: (index + 1) * POSITION_STEP }))
    .filter((update, index) => ordered[index]?.position !== update.position);
}

/**
 * Moves the element at `index` of a list sorted by position one step up (−1) or down (+1).
 * The element gets a position between its new neighbours; when there is no room left
 * (or positions collide), the whole list is renumbered. Returns the rows to update
 * (empty at the edges).
 */
export function computeMove(
  sorted: readonly Positioned[],
  index: number,
  offset: -1 | 1,
): PositionUpdate[] {
  const target = index + offset;
  const moving = sorted[index];
  if (!moving || target < 0 || target >= sorted.length) return [];

  const without = sorted.filter((_, i) => i !== index);
  // Neighbours once the element sits at `target` in the list without it.
  const before = without[target - 1];
  const after = without[target];

  let position: number | null;
  if (before && after) {
    position =
      after.position - before.position >= 2
        ? Math.floor((before.position + after.position) / 2)
        : null;
  } else if (after) {
    position = after.position - POSITION_STEP;
  } else if (before) {
    position = before.position + POSITION_STEP;
  } else {
    position = null;
  }

  if (position !== null) return [{ id: moving.id, position }];

  const reordered = [...without];
  reordered.splice(target, 0, moving);
  return renumber(reordered);
}

/** Applies position updates to a list (for optimistic updates). */
export function applyPositions<T extends Positioned>(
  list: readonly T[],
  updates: readonly PositionUpdate[],
): T[] {
  const byId = new Map(updates.map((update) => [update.id, update.position]));
  return list.map((element) =>
    byId.has(element.id) ? { ...element, position: byId.get(element.id) as number } : element,
  );
}

// ---------------------------------------------------------------------------
// Profile of the day (§6.1)
// ---------------------------------------------------------------------------

/**
 * profile(day) = the override for that date if any, else the week schedule for its ISO
 * weekday if any, else none (null).
 */
export function resolveProfileId(
  day: string,
  overrides: readonly Pick<ProfileOverride, 'day' | 'profile_id'>[],
  week: readonly Pick<WeekScheduleRow, 'weekday' | 'profile_id'>[],
): string | null {
  const override = overrides.find((row) => row.day === day);
  if (override) return override.profile_id;
  const weekday = isoWeekday(day);
  return week.find((row) => row.weekday === weekday)?.profile_id ?? null;
}

// ---------------------------------------------------------------------------
// Week schedule
// ---------------------------------------------------------------------------

export const WEEKDAYS = [
  { weekday: 1, label: 'Lundi' },
  { weekday: 2, label: 'Mardi' },
  { weekday: 3, label: 'Mercredi' },
  { weekday: 4, label: 'Jeudi' },
  { weekday: 5, label: 'Vendredi' },
  { weekday: 6, label: 'Samedi' },
  { weekday: 7, label: 'Dimanche' },
] as const;

/** "lundi", "lundi et mardi", "lundi, mardi et jeudi". */
export function joinFrench(words: readonly string[]): string {
  if (words.length <= 1) return words[0] ?? '';
  return `${words.slice(0, -1).join(', ')} et ${words[words.length - 1]}`;
}

/** Weekday labels (lowercase) that use this profile, Monday first. */
export function daysUsingProfile(
  week: readonly Pick<WeekScheduleRow, 'weekday' | 'profile_id'>[],
  profileId: string,
): string[] {
  return WEEKDAYS.filter(({ weekday }) =>
    week.some((row) => row.weekday === weekday && row.profile_id === profileId),
  ).map(({ label }) => label.toLowerCase());
}

/** The sentence of the delete confirmation about the week schedule. */
export function deleteProfileWeekMessage(days: readonly string[]): string {
  if (days.length === 0) return 'Aucun jour de la semaine type ne l’utilise.';
  if (days.length === 7) return 'Tous les jours de la semaine type passeront à « Aucun ».';
  const list = joinFrench(days);
  return `${list.charAt(0).toUpperCase()}${list.slice(1)} ${days.length > 1 ? 'passeront' : 'passera'} à « Aucun ».`;
}

// ---------------------------------------------------------------------------
// Profile contents
// ---------------------------------------------------------------------------

interface ItemLike {
  id: string;
  archived_at: string | null;
}

/** Links of a profile, in display order, archived items left out unless `includeArchived`. */
export function profileLinks<
  L extends Pick<ProfileItem, 'profile_id' | 'item_id' | 'position' | 'id'>,
>(
  links: readonly L[],
  profileId: string,
  itemsById: ReadonlyMap<string, ItemLike>,
  includeArchived = false,
): L[] {
  return sortByPosition(
    links.filter((link) => {
      if (link.profile_id !== profileId) return false;
      const item = itemsById.get(link.item_id);
      if (!item) return false;
      return includeArchived || item.archived_at === null;
    }),
  );
}

/** Minimum and bonus counts of a profile (archived items do not count). */
export function profileCounts(
  links: readonly Pick<ProfileItem, 'profile_id' | 'item_id' | 'level' | 'position' | 'id'>[],
  profileId: string,
  itemsById: ReadonlyMap<string, ItemLike>,
): { minimum: number; bonus: number } {
  const active = profileLinks(links, profileId, itemsById);
  const minimum = active.filter((link) => link.level === 'minimum').length;
  return { minimum, bonus: active.length - minimum };
}

/** "4 items minimum · 1 bonus", "2 bonus", "Aucun item". */
export function profileSummary({ minimum, bonus }: { minimum: number; bonus: number }): string {
  const parts: string[] = [];
  if (minimum > 0) parts.push(`${plural(minimum, 'item')} minimum`);
  if (bonus > 0) parts.push(`${bonus} bonus`);
  return parts.length > 0 ? parts.join(' · ') : 'Aucun item';
}

/** "Après le déjeuner" → kept; "   " → null (no cue). */
export function normalizeCue(cue: string): string | null {
  const text = cue.trim().replace(/\s+/g, ' ');
  return text === '' ? null : text;
}

export function validateProfileName(name: string): string | undefined {
  const text = name.trim().replace(/\s+/g, ' ');
  if (text === '') return 'Donne un nom à ce profil.';
  if (text.length > PROFILE_NAME_MAX) {
    return `Le nom fait ${text.length} caractères, ${PROFILE_NAME_MAX} au maximum.`;
  }
  return undefined;
}

const collator = new Intl.Collator('fr', { sensitivity: 'base' });

/** Another profile already has this name (ignoring case and accents). */
export function findDuplicateProfileName(
  profiles: readonly Pick<DayProfile, 'id' | 'name'>[],
  name: string,
  excludeId?: string,
): boolean {
  const wanted = name.trim().replace(/\s+/g, ' ');
  if (wanted === '') return false;
  return profiles.some(
    (profile) => profile.id !== excludeId && collator.compare(profile.name, wanted) === 0,
  );
}

export function levelLabel(level: ItemLevel): string {
  return level === 'minimum' ? 'Minimum' : 'Bonus';
}
