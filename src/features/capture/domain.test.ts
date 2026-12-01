import {
  archivePatch,
  completePatch,
  dateShortcuts,
  groupUpcoming,
  isPlannableDay,
  justToday,
  planPatch,
  restorePatch,
  sortInbox,
  startOfDayIso,
  uncompletePatch,
  unplanPatch,
  validateCaptureText,
  type Capture,
} from './domain';

const today = '2026-12-01';

function capture(overrides: Partial<Capture> = {}): Capture {
  return {
    id: 'c',
    user_id: 'u',
    text: 'Appeler',
    status: 'inbox',
    planned_date: null,
    returned: false,
    original_date: null,
    done_at: null,
    created_at: '2026-12-01T08:00:00Z',
    updated_at: '2026-12-01T08:00:00Z',
    ...overrides,
  };
}

describe('validateCaptureText', () => {
  it.each(['', '   ', '\n'])('refuses blank text %j', (text) => {
    expect(validateCaptureText(text).ok).toBe(false);
  });

  it('trims and accepts up to 500 characters', () => {
    expect(validateCaptureText('  Croquettes ')).toEqual({ ok: true, text: 'Croquettes' });
    expect(validateCaptureText('a'.repeat(500)).ok).toBe(true);
    expect(validateCaptureText('a'.repeat(501))).toEqual({
      ok: false,
      error: '501 caractères, 500 au maximum.',
    });
  });
});

describe('transitions (§6.5)', () => {
  it('→ Aujourd’hui / → date: planned for that day, no longer returned', () => {
    expect(planPatch(today)).toEqual({
      status: 'planned',
      planned_date: today,
      done_at: null,
      returned: false,
    });
  });

  it('→ Traité: archived', () => {
    expect(archivePatch()).toEqual({ status: 'archived', planned_date: null });
  });

  it('undo of Traité restores the previous state', () => {
    const previous = capture({ returned: true });
    expect(restorePatch(previous)).toEqual({
      status: 'inbox',
      planned_date: null,
      done_at: null,
      returned: true,
    });
  });

  it('check: done now, date cleared (schema rule); uncheck: planned today again', () => {
    expect(completePatch('2026-12-01T10:00:00Z')).toEqual({
      status: 'done',
      planned_date: null,
      done_at: '2026-12-01T10:00:00Z',
    });
    expect(uncompletePatch(today)).toEqual({
      status: 'planned',
      planned_date: today,
      done_at: null,
    });
  });

  it('remove from today / back to the Capture: inbox without date', () => {
    expect(unplanPatch()).toEqual({ status: 'inbox', planned_date: null, done_at: null });
  });
});

describe('sortInbox', () => {
  it('puts returned tasks first (oldest first), then new ones (most recent first)', () => {
    const list = [
      capture({ id: 'new-old', created_at: '2026-12-01T07:00:00Z' }),
      capture({ id: 'ret-recent', returned: true, original_date: '2026-11-30' }),
      capture({ id: 'new-recent', created_at: '2026-12-01T09:00:00Z' }),
      capture({ id: 'ret-old', returned: true, original_date: '2026-11-25' }),
      capture({ id: 'planned', status: 'planned', planned_date: today }),
      capture({ id: 'archived', status: 'archived' }),
    ];
    expect(sortInbox(list).map((c) => c.id)).toEqual([
      'ret-old',
      'ret-recent',
      'new-recent',
      'new-old',
    ]);
  });
});

describe('groupUpcoming', () => {
  it('groups planned tasks after today by date', () => {
    const list = [
      capture({ id: 'a', status: 'planned', planned_date: '2026-12-04' }),
      capture({ id: 'b', status: 'planned', planned_date: '2026-12-02' }),
      capture({
        id: 'c',
        status: 'planned',
        planned_date: '2026-12-04',
        created_at: '2026-12-01T09:00:00Z',
      }),
      capture({ id: 'today', status: 'planned', planned_date: today }),
      capture({ id: 'inbox' }),
    ];
    expect(groupUpcoming(list, today).map((g) => [g.day, g.captures.map((c) => c.id)])).toEqual([
      ['2026-12-02', ['b']],
      ['2026-12-04', ['a', 'c']],
    ]);
  });

  it('a task planned in 3 days then sent back to the Capture tomorrow has no date anymore', () => {
    const planned = { ...capture(), ...planPatch('2026-12-04') } as Capture;
    const back = { ...planned, ...unplanPatch() } as Capture;
    expect(back).toMatchObject({ status: 'inbox', planned_date: null });
    expect(groupUpcoming([back], '2026-12-02')).toEqual([]);
    expect(sortInbox([back]).map((c) => c.id)).toEqual(['c']);
  });
});

describe('justToday', () => {
  it('keeps today’s planned tasks and those done today (local day)', () => {
    const list = [
      capture({ id: 'planned', status: 'planned', planned_date: today }),
      capture({ id: 'tomorrow', status: 'planned', planned_date: '2026-12-02' }),
      // 00:30 in Paris on December 1st = still November 30th in UTC.
      capture({ id: 'done-early', status: 'done', done_at: '2026-11-30T23:30:00Z' }),
      capture({ id: 'done-yesterday', status: 'done', done_at: '2026-11-30T20:00:00Z' }),
      capture({ id: 'inbox' }),
    ];
    expect(
      justToday(list, today)
        .map((c) => c.id)
        .sort(),
    ).toEqual(['done-early', 'planned']);
  });

  it('computes the local start of the day', () => {
    expect(startOfDayIso(today)).toBe('2026-11-30T23:00:00.000Z');
  });
});

describe('dates', () => {
  it('offers Demain then the next days', () => {
    expect(dateShortcuts(today, 3)).toEqual([
      { day: '2026-12-02', label: 'Demain' },
      { day: '2026-12-03', label: 'Jeu. 3 déc.' },
      { day: '2026-12-04', label: 'Ven. 4 déc.' },
    ]);
  });

  it('refuses past dates; today is allowed (same as "Aujourd’hui")', () => {
    expect(isPlannableDay('2026-11-30', today)).toBe(false);
    expect(isPlannableDay(today, today)).toBe(true);
    expect(isPlannableDay('2026-12-25', today)).toBe(true);
    expect(isPlannableDay('', today)).toBe(false);
  });
});
