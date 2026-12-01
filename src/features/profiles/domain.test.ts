import {
  applyPositions,
  computeMove,
  daysUsingProfile,
  deleteProfileWeekMessage,
  findDuplicateProfileName,
  joinFrench,
  nextPosition,
  normalizeCue,
  POSITION_STEP,
  profileCounts,
  profileLinks,
  profileSummary,
  renumber,
  resolveProfileId,
  sortByPosition,
  validateProfileName,
  type Positioned,
} from './domain';

const list = (...positions: number[]): Positioned[] =>
  positions.map((position, i) => ({ id: String.fromCharCode(97 + i), position }));

/** Order of ids after applying the updates. */
function orderAfter(sorted: Positioned[], index: number, offset: -1 | 1): string[] {
  return sortByPosition(applyPositions(sorted, computeMove(sorted, index, offset))).map(
    (e) => e.id,
  );
}

describe('positions', () => {
  it('appends with a spaced position', () => {
    expect(nextPosition([])).toBe(POSITION_STEP);
    expect(nextPosition(list(10, 20, 35))).toBe(45);
  });

  it('moves up between the new neighbours with a single update', () => {
    const sorted = list(10, 20, 30);
    expect(computeMove(sorted, 2, -1)).toEqual([{ id: 'c', position: 15 }]);
    expect(orderAfter(sorted, 2, -1)).toEqual(['a', 'c', 'b']);
  });

  it('moves down between the new neighbours', () => {
    const sorted = list(10, 20, 30);
    expect(computeMove(sorted, 0, 1)).toEqual([{ id: 'a', position: 25 }]);
    expect(orderAfter(sorted, 0, 1)).toEqual(['b', 'a', 'c']);
  });

  it('moves to the top and to the bottom', () => {
    const sorted = list(10, 20, 30);
    expect(computeMove(sorted, 1, -1)).toEqual([{ id: 'b', position: 0 }]);
    expect(computeMove(sorted, 1, 1)).toEqual([{ id: 'b', position: 40 }]);
  });

  it('does nothing at the edges', () => {
    expect(computeMove(list(10, 20), 0, -1)).toEqual([]);
    expect(computeMove(list(10, 20), 1, 1)).toEqual([]);
    expect(computeMove([], 0, 1)).toEqual([]);
  });

  it('renumbers the whole list when there is no room left', () => {
    const sorted = list(10, 11, 12);
    const updates = computeMove(sorted, 2, -1);
    expect(updates).toEqual([
      { id: 'c', position: 20 },
      { id: 'b', position: 30 },
    ]);
    expect(orderAfter(sorted, 2, -1)).toEqual(['a', 'c', 'b']);
  });

  it('renumbers when positions collide', () => {
    const sorted = list(10, 10, 10);
    expect(orderAfter(sorted, 0, 1)).toEqual(['b', 'a', 'c']);
  });

  it('keeps a consistent order over many moves', () => {
    let current = list(10, 20, 30, 40, 50);
    for (let i = 0; i < 30; i += 1) {
      const index = 1 + (i % 3);
      const updates = computeMove(sortByPosition(current), index, i % 2 === 0 ? -1 : 1);
      current = applyPositions(current, updates);
      const positions = sortByPosition(current).map((e) => e.position);
      expect(new Set(positions).size).toBe(positions.length);
    }
  });

  it('renumber returns only changed rows', () => {
    expect(renumber(list(10, 25, 30))).toEqual([{ id: 'b', position: 20 }]);
  });
});

describe('resolveProfileId (§6.1)', () => {
  const week = [
    { weekday: 1, profile_id: 'semaine' },
    { weekday: 2, profile_id: 'semaine' },
    { weekday: 6, profile_id: 'weekend' },
  ];

  it('uses the override for that date first', () => {
    const overrides = [{ day: '2026-11-30', profile_id: 'special' }];
    expect(resolveProfileId('2026-11-30', overrides, week)).toBe('special');
  });

  it('else uses the week schedule of the ISO weekday', () => {
    expect(resolveProfileId('2026-11-30', [], week)).toBe('semaine'); // Monday
    expect(resolveProfileId('2026-12-05', [], week)).toBe('weekend'); // Saturday
  });

  it('else returns none', () => {
    expect(resolveProfileId('2026-12-06', [], week)).toBeNull(); // Sunday, unassigned
    expect(resolveProfileId('2026-12-01', [], [])).toBeNull();
  });

  it('ignores overrides of other dates', () => {
    expect(resolveProfileId('2026-12-01', [{ day: '2026-12-02', profile_id: 'x' }], week)).toBe(
      'semaine',
    );
  });
});

describe('week schedule', () => {
  it('joins French lists', () => {
    expect(joinFrench([])).toBe('');
    expect(joinFrench(['lundi'])).toBe('lundi');
    expect(joinFrench(['lundi', 'mardi'])).toBe('lundi et mardi');
    expect(joinFrench(['lundi', 'mardi', 'jeudi'])).toBe('lundi, mardi et jeudi');
  });

  it('lists the days that use a profile, Monday first', () => {
    const week = [
      { weekday: 4, profile_id: 'p' },
      { weekday: 1, profile_id: 'p' },
      { weekday: 2, profile_id: 'q' },
    ];
    expect(daysUsingProfile(week, 'p')).toEqual(['lundi', 'jeudi']);
  });

  it.each([
    [[], 'Aucun jour de la semaine type ne l’utilise.'],
    [['mardi'], 'Mardi passera à « Aucun ».'],
    [['lundi', 'jeudi'], 'Lundi et jeudi passeront à « Aucun ».'],
  ])('explains the week impact of a deletion: %j', (days, message) => {
    expect(deleteProfileWeekMessage(days)).toBe(message);
  });

  it('says "every day" when the profile is used all week', () => {
    const days = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
    expect(deleteProfileWeekMessage(days)).toMatch(/Tous les jours/);
  });
});

describe('profile contents', () => {
  const itemsById = new Map([
    ['i1', { id: 'i1', archived_at: null }],
    ['i2', { id: 'i2', archived_at: null }],
    ['i3', { id: 'i3', archived_at: '2026-11-01' }],
  ]);
  const links = [
    { id: 'l2', profile_id: 'p', item_id: 'i2', level: 'bonus' as const, position: 20 },
    { id: 'l1', profile_id: 'p', item_id: 'i1', level: 'minimum' as const, position: 10 },
    { id: 'l3', profile_id: 'p', item_id: 'i3', level: 'minimum' as const, position: 30 },
    { id: 'l4', profile_id: 'q', item_id: 'i1', level: 'bonus' as const, position: 10 },
    { id: 'l5', profile_id: 'p', item_id: 'gone', level: 'minimum' as const, position: 40 },
  ];

  it('orders a profile’s links and leaves archived items out', () => {
    expect(profileLinks(links, 'p', itemsById).map((l) => l.id)).toEqual(['l1', 'l2']);
    expect(profileLinks(links, 'p', itemsById, true).map((l) => l.id)).toEqual(['l1', 'l2', 'l3']);
  });

  it('counts minimum and bonus items without archived ones', () => {
    expect(profileCounts(links, 'p', itemsById)).toEqual({ minimum: 1, bonus: 1 });
    expect(profileCounts(links, 'q', itemsById)).toEqual({ minimum: 0, bonus: 1 });
  });

  it.each([
    [{ minimum: 4, bonus: 1 }, '4 items minimum · 1 bonus'],
    [{ minimum: 1, bonus: 0 }, '1 item minimum'],
    [{ minimum: 0, bonus: 2 }, '2 bonus'],
    [{ minimum: 0, bonus: 0 }, 'Aucun item'],
  ])('summarizes %j', (counts, text) => {
    expect(profileSummary(counts)).toBe(text);
  });
});

describe('names and cues', () => {
  it('validates the profile name', () => {
    expect(validateProfileName('  ')).toBe('Donne un nom à ce profil.');
    expect(validateProfileName('a'.repeat(80))).toBeUndefined();
    expect(validateProfileName('a'.repeat(81))).toMatch(/81/);
  });

  it('finds a duplicate name, ignoring case and accents', () => {
    const profiles = [{ id: 'p', name: 'Été' }];
    expect(findDuplicateProfileName(profiles, ' ete ')).toBe(true);
    expect(findDuplicateProfileName(profiles, 'Été', 'p')).toBe(false);
    expect(findDuplicateProfileName(profiles, '')).toBe(false);
  });

  it('normalizes a cue, empty meaning no cue', () => {
    expect(normalizeCue('  après   le déjeuner ')).toBe('après le déjeuner');
    expect(normalizeCue('   ')).toBeNull();
  });
});
