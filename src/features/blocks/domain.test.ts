import {
  adjustTime,
  blockStatus,
  elapsedSeconds,
  findLastNote,
  finishPatch,
  formatChrono,
  formatDuration,
  otherRunningSession,
  pausePatch,
  reopenPatch,
  sortForCarousel,
  staleRunningSession,
  startPatch,
  statusLabel,
  TIME_STEP_SECONDS,
  type BlockSession,
} from './domain';

const T0 = Date.parse('2026-12-01T09:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString();

function session(overrides: Partial<BlockSession> = {}): BlockSession {
  return {
    id: 's1',
    user_id: 'u',
    item_id: 'bloc',
    day: '2026-12-01',
    status: 'running',
    elapsed_seconds: 0,
    resumed_at: iso(T0),
    note: null,
    started_at: iso(T0),
    ended_at: null,
    updated_at: iso(T0),
    ...overrides,
  };
}

describe('elapsedSeconds', () => {
  it('is 0 without a session', () => {
    expect(elapsedSeconds(null, T0)).toBe(0);
  });

  it('adds the running stretch to the stored time', () => {
    expect(elapsedSeconds(session({ elapsed_seconds: 600 }), T0 + 125_000)).toBe(725);
  });

  it('stays right after hours of sleep (computed, not accumulated)', () => {
    expect(elapsedSeconds(session(), T0 + 40 * 60_000)).toBe(2400);
    expect(elapsedSeconds(session(), T0 + 9 * 3_600_000)).toBe(32_400);
  });

  it('ignores the clock for a paused or done session', () => {
    const paused = session({ status: 'paused', resumed_at: null, elapsed_seconds: 900 });
    expect(elapsedSeconds(paused, T0 + 3_600_000)).toBe(900);
    expect(elapsedSeconds({ ...paused, status: 'done' }, T0 + 3_600_000)).toBe(900);
  });

  it('never goes negative when a device clock is behind', () => {
    expect(elapsedSeconds(session({ elapsed_seconds: 60 }), T0 - 10_000)).toBe(60);
  });
});

describe('formatting', () => {
  it.each([
    [0, '0:00'],
    [65, '1:05'],
    [2620, '43:40'],
    [3725, '1:02:05'],
  ])('chrono %i → %s', (seconds, text) => {
    expect(formatChrono(seconds)).toBe(text);
  });

  it.each([
    [0, '0 min'],
    [2700, '45 min'],
    [3600, '1 h'],
    [5460, '1 h 31'],
  ])('duration %i → %s', (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });

  it('labels statuses in words', () => {
    expect(blockStatus(null)).toBe('todo');
    expect(statusLabel(blockStatus(null))).toBe('À faire');
    expect(statusLabel('running')).toBe('En cours');
    expect(statusLabel('paused')).toBe('En pause');
    expect(statusLabel('done')).toBe('Fait');
  });
});

describe('transitions', () => {
  it('starts: running from now, started_at set the first time', () => {
    expect(startPatch(null, iso(T0))).toEqual({
      status: 'running',
      resumed_at: iso(T0),
      started_at: iso(T0),
      ended_at: null,
    });
  });

  it('resumes: keeps the first started_at', () => {
    const later = iso(T0 + 3_600_000);
    expect(startPatch({ started_at: iso(T0) }, later)).toMatchObject({
      resumed_at: later,
      started_at: iso(T0),
    });
  });

  it('pauses: adds the running stretch, clears resumed_at', () => {
    expect(pausePatch(session({ elapsed_seconds: 300 }), iso(T0 + 600_000))).toEqual({
      status: 'paused',
      elapsed_seconds: 900,
      resumed_at: null,
    });
  });

  it('pause then resume keeps the cumulated time', () => {
    const paused = { ...session(), ...pausePatch(session(), iso(T0 + 600_000)) } as BlockSession;
    const resumed = { ...paused, ...startPatch(paused, iso(T0 + 3_600_000)) } as BlockSession;
    expect(elapsedSeconds(resumed, T0 + 3_660_000)).toBe(660);
  });

  it('finishes with the (corrected) time and the note', () => {
    expect(finishPatch(4321.4, [{ label: 'Où j’en suis', value: 'Paiement' }], iso(T0))).toEqual({
      status: 'done',
      elapsed_seconds: 4321,
      resumed_at: null,
      ended_at: iso(T0),
      note: [{ label: 'Où j’en suis', value: 'Paiement' }],
    });
  });

  it('accepts a time corrected to 0', () => {
    expect(finishPatch(0, null, iso(T0))).toMatchObject({ elapsed_seconds: 0, note: null });
  });

  it('reopens as paused, keeping the note', () => {
    expect(reopenPatch()).toEqual({ status: 'paused', resumed_at: null, ended_at: null });
    expect(reopenPatch()).not.toHaveProperty('note');
  });
});

describe('adjustTime', () => {
  it('moves by 5-minute steps and never below 0', () => {
    expect(adjustTime(2620, 1)).toBe(2620 + TIME_STEP_SECONDS);
    expect(adjustTime(2620, -1)).toBe(2620 - TIME_STEP_SECONDS);
    expect(adjustTime(120, -1)).toBe(0);
  });
});

describe('sortForCarousel', () => {
  it('puts done blocks last, keeping the profile order otherwise', () => {
    const blocks = [
      { id: 'a', session: { status: 'done' as const } },
      { id: 'b', session: null },
      { id: 'c', session: { status: 'running' as const } },
      { id: 'd', session: { status: 'done' as const } },
      { id: 'e', session: { status: 'paused' as const } },
    ];
    expect(sortForCarousel(blocks).map((b) => b.id)).toEqual(['b', 'c', 'e', 'a', 'd']);
  });
});

describe('findLastNote', () => {
  const note = (value: string) => [{ label: 'Où j’en suis', value }];
  const done = (day: string, value: string | null, endedAt = `${day}T18:00:00Z`) =>
    session({ day, status: 'done', note: value === null ? null : note(value), ended_at: endedAt });

  it('takes the most recent done session with a note', () => {
    const sessions = [
      done('2026-11-28', 'vieux'),
      done('2026-11-30', 'hier'),
      done('2026-11-29', 'avant'),
    ];
    expect(findLastNote(sessions, 'bloc', '2026-12-01')).toEqual({
      day: '2026-11-30',
      note: note('hier'),
    });
  });

  it('includes today once the block is done', () => {
    const sessions = [done('2026-11-30', 'hier'), done('2026-12-01', 'aujourd’hui')];
    expect(findLastNote(sessions, 'bloc', '2026-12-01')?.day).toBe('2026-12-01');
  });

  it('skips sessions without note, not done, of other blocks, or in the future', () => {
    const sessions = [
      done('2026-11-30', 'gardée'),
      done('2026-12-01', null),
      session({ day: '2026-12-01', status: 'paused', note: note('rouverte') }),
      { ...done('2026-12-01', 'autre bloc'), item_id: 'other' },
      done('2026-12-02', 'futur'),
      done('2026-12-01', '   '),
    ];
    expect(findLastNote(sessions, 'bloc', '2026-12-01')?.note).toEqual(note('gardée'));
  });

  it('is null without any note', () => {
    expect(findLastNote([], 'bloc', '2026-12-01')).toBeNull();
  });
});

describe('running sessions', () => {
  const running = [session({ id: 'old', item_id: 'bloc', day: '2026-11-30' })];

  it('finds a block still running from an earlier day', () => {
    expect(staleRunningSession(running, '2026-12-01')?.id).toBe('old');
    expect(staleRunningSession(running, '2026-11-30')).toBeNull();
  });

  it('finds another running block, whatever its day', () => {
    expect(otherRunningSession(running, 'veille', '2026-12-01')?.id).toBe('old');
    expect(otherRunningSession(running, 'bloc', '2026-11-30')).toBeNull();
    // Same block, but yesterday's session: still "another" session to pause first.
    expect(otherRunningSession(running, 'bloc', '2026-12-01')?.id).toBe('old');
  });
});
