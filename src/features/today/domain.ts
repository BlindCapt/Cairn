/**
 * Today's rules (pure functions): which profile, which tasks, the "minimum day" gauge.
 * See docs/mvp-plan.md §6.1, §6.2, §6.3 and Lot 4.
 */
import type { BlockSession } from '@/features/blocks';
import type { Item } from '@/features/items';
import { resolveProfileId, type DayProfile, type ProfileItem } from '@/features/profiles';
import { parseNote, type Note } from '@/shared/lib/notes';
import type { Tables } from '@/types/database';

export type ItemCheck = Tables<'item_checks'>;
export type { BlockSession };
export type ProfileOverride = Tables<'profile_overrides'>;

export interface TodayTask {
  link: ProfileItem;
  item: Item;
  /** Today's check, if the task is done. */
  check: ItemCheck | null;
  /** Note of the check, read safely. */
  note: Note | null;
}

export interface TodayBlock {
  link: ProfileItem;
  item: Item;
  session: BlockSession | null;
}

export interface Gauge {
  done: number;
  total: number;
  /** Whether minimum blocks are part of the total ("blocs inclus"). */
  includesBlocks: boolean;
}

export type TodayView =
  | { kind: 'no-profile' }
  | {
      kind: 'profile';
      profile: DayProfile;
      minimumTasks: TodayTask[];
      bonusTasks: TodayTask[];
      minimumBlocks: TodayBlock[];
      bonusBlocks: TodayBlock[];
      gauge: Gauge;
    };

export interface TodayInput {
  day: string;
  overrides: readonly Pick<ProfileOverride, 'day' | 'profile_id'>[];
  week: readonly { weekday: number; profile_id: string }[];
  profiles: readonly DayProfile[];
  links: readonly ProfileItem[];
  itemsById: ReadonlyMap<string, Item>;
  checks: readonly ItemCheck[];
  sessions: readonly BlockSession[];
}

/** §6.2: minimum tasks checked today + minimum blocks with a "done" session today. */
export function computeGauge(
  minimumTasks: readonly TodayTask[],
  minimumBlocks: readonly TodayBlock[],
): Gauge {
  const doneTasks = minimumTasks.filter((task) => task.check !== null).length;
  const doneBlocks = minimumBlocks.filter((block) => block.session?.status === 'done').length;
  return {
    done: doneTasks + doneBlocks,
    total: minimumTasks.length + minimumBlocks.length,
    includesBlocks: minimumBlocks.length > 0,
  };
}

export function isMinimumReached(gauge: Gauge): boolean {
  return gauge.total > 0 && gauge.done >= gauge.total;
}

/** Everything Today shows, from raw rows. Archived items are ignored (§6.1). */
export function buildTodayView(input: TodayInput): TodayView {
  const profileId = resolveProfileId(input.day, input.overrides, input.week);
  const profile = input.profiles.find((p) => p.id === profileId);
  if (!profile) return { kind: 'no-profile' };

  const links = input.links
    .filter((link) => link.profile_id === profile.id)
    .sort((a, b) => a.position - b.position);

  const minimumTasks: TodayTask[] = [];
  const bonusTasks: TodayTask[] = [];
  const minimumBlocks: TodayBlock[] = [];
  const bonusBlocks: TodayBlock[] = [];

  for (const link of links) {
    const item = input.itemsById.get(link.item_id);
    if (!item || item.archived_at !== null) continue;
    if (item.type === 'block') {
      const session =
        input.sessions.find((s) => s.item_id === item.id && s.day === input.day) ?? null;
      (link.level === 'minimum' ? minimumBlocks : bonusBlocks).push({ link, item, session });
    } else {
      const check = input.checks.find((c) => c.item_id === item.id && c.day === input.day) ?? null;
      const task = { link, item, check, note: check ? parseNote(check.note) : null };
      (link.level === 'minimum' ? minimumTasks : bonusTasks).push(task);
    }
  }

  return {
    kind: 'profile',
    profile,
    minimumTasks,
    bonusTasks,
    minimumBlocks,
    bonusBlocks,
    gauge: computeGauge(minimumTasks, minimumBlocks),
  };
}
