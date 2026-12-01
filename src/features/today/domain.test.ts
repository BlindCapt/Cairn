import { makeItem, makeLink, makeProfile } from '@/test/factories';
import {
  buildTodayView,
  computeGauge,
  isMinimumReached,
  type ItemCheck,
  type TodayInput,
} from './domain';

const day = '2026-12-01'; // Tuesday
const link = (overrides: Parameters<typeof makeLink>[0]) =>
  makeLink({ profile_id: 'p1', ...overrides });
const profile = makeProfile({ id: 'p1', name: 'Semaine' });
const items = [
  makeItem({ id: 'menage', label: 'Ménage' }),
  makeItem({ id: 'balade', label: 'Balade' }),
  makeItem({ id: 'courses', label: 'Courses' }),
  makeItem({ id: 'bloc', label: 'Bloc projet', type: 'block' }),
  makeItem({ id: 'veille', label: 'Veille', type: 'block' }),
  makeItem({ id: 'vieux', label: 'Vieux', archived_at: '2026-11-30T10:00:00Z' }),
];

function check(itemId: string, overrides: Partial<ItemCheck> = {}): ItemCheck {
  return {
    id: `check-${itemId}`,
    user_id: 'user-1',
    item_id: itemId,
    day,
    note: null,
    checked_at: '2026-12-01T09:00:00Z',
    ...overrides,
  };
}

function input(overrides: Partial<TodayInput> = {}): TodayInput {
  return {
    day,
    overrides: [],
    week: [{ weekday: 2, profile_id: 'p1' }],
    profiles: [profile],
    links: [
      link({
        id: 'l1',
        item_id: 'balade',
        level: 'minimum',
        position: 20,
        cue: 'après le déjeuner',
      }),
      link({ id: 'l2', item_id: 'menage', level: 'minimum', position: 10 }),
      link({ id: 'l3', item_id: 'courses', level: 'bonus', position: 30 }),
      link({ id: 'l4', item_id: 'bloc', level: 'minimum', position: 5 }),
      link({ id: 'l5', item_id: 'veille', level: 'bonus', position: 40 }),
      link({ id: 'l6', item_id: 'vieux', level: 'minimum', position: 50 }),
      makeLink({ id: 'other', profile_id: 'p2', item_id: 'menage', level: 'bonus' }),
    ],
    itemsById: new Map(items.map((item) => [item.id, item])),
    checks: [],
    sessions: [],
    ...overrides,
  };
}

describe('buildTodayView', () => {
  it('uses the week schedule profile and splits tasks into minimum and bonus, in profile order', () => {
    const view = buildTodayView(input());
    if (view.kind !== 'profile') throw new Error('expected a profile');
    expect(view.profile.name).toBe('Semaine');
    expect(view.minimumTasks.map((t) => t.item.label)).toEqual(['Ménage', 'Balade']);
    expect(view.minimumTasks[1]?.link.cue).toBe('après le déjeuner');
    expect(view.bonusTasks.map((t) => t.item.label)).toEqual(['Courses']);
  });

  it('keeps blocks out of the checklist', () => {
    const view = buildTodayView(input());
    if (view.kind !== 'profile') throw new Error('expected a profile');
    expect(view.minimumBlocks.map((b) => b.item.label)).toEqual(['Bloc projet']);
    expect(view.bonusBlocks.map((b) => b.item.label)).toEqual(['Veille']);
  });

  it('ignores archived items, even when still linked', () => {
    const view = buildTodayView(input());
    if (view.kind !== 'profile') throw new Error('expected a profile');
    expect(view.minimumTasks.some((t) => t.item.id === 'vieux')).toBe(false);
  });

  it('prefers the override of the day', () => {
    const other = makeProfile({ id: 'p2', name: 'Spécial' });
    const view = buildTodayView(
      input({ profiles: [profile, other], overrides: [{ day, profile_id: 'p2' }] }),
    );
    if (view.kind !== 'profile') throw new Error('expected a profile');
    expect(view.profile.name).toBe('Spécial');
    expect(view.bonusTasks.map((t) => t.item.id)).toEqual(['menage']);
  });

  it('has no profile when the day is not scheduled', () => {
    expect(buildTodayView(input({ week: [{ weekday: 1, profile_id: 'p1' }] })).kind).toBe(
      'no-profile',
    );
  });

  it('has no profile when the scheduled profile no longer exists', () => {
    expect(buildTodayView(input({ profiles: [] })).kind).toBe('no-profile');
  });

  it('attaches today’s checks and their notes, not other days’', () => {
    const view = buildTodayView(
      input({
        checks: [
          check('menage', { note: [{ label: 'Où', value: 'cuisine' }] }),
          check('balade', { day: '2026-11-30' }),
        ],
      }),
    );
    if (view.kind !== 'profile') throw new Error('expected a profile');
    expect(view.minimumTasks[0]?.note).toEqual([{ label: 'Où', value: 'cuisine' }]);
    expect(view.minimumTasks[1]?.check).toBeNull();
  });
});

describe('gauge (§6.2)', () => {
  it('counts minimum tasks and minimum blocks; bonus never counts', () => {
    const view = buildTodayView(input({ checks: [check('menage'), check('courses')] }));
    if (view.kind !== 'profile') throw new Error('expected a profile');
    expect(view.gauge).toEqual({ done: 1, total: 3, includesBlocks: true });
  });

  it('counts a minimum block only when its session is done today', () => {
    const session = (status: 'running' | 'done') => ({
      id: 's',
      user_id: 'user-1',
      item_id: 'bloc',
      day,
      status,
      elapsed_seconds: 600,
      resumed_at: null,
      note: null,
      started_at: null,
      ended_at: null,
      updated_at: '2026-12-01T10:00:00Z',
    });
    const running = buildTodayView(input({ sessions: [session('running')] }));
    const done = buildTodayView(input({ sessions: [session('done')] }));
    if (running.kind !== 'profile' || done.kind !== 'profile') throw new Error('expected profiles');
    expect(running.gauge.done).toBe(0);
    expect(done.gauge.done).toBe(1);
  });

  it('has no gauge when the profile has no minimum item', () => {
    expect(computeGauge([], [])).toEqual({ done: 0, total: 0, includesBlocks: false });
    expect(isMinimumReached({ done: 0, total: 0, includesBlocks: false })).toBe(false);
  });

  it('is reached when every minimum task is checked, and stops being reached when one is unchecked', () => {
    const links = input().links.filter((l) => l.item_id === 'menage' || l.item_id === 'balade');
    const all = buildTodayView(input({ links, checks: [check('menage'), check('balade')] }));
    const one = buildTodayView(input({ links, checks: [check('menage')] }));
    if (all.kind !== 'profile' || one.kind !== 'profile') throw new Error('expected profiles');
    expect(isMinimumReached(all.gauge)).toBe(true);
    expect(isMinimumReached(one.gauge)).toBe(false);
  });
});
