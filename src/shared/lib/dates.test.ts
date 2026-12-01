import {
  addDays,
  capitalize,
  formatLongDate,
  formatRelativeDay,
  formatShortDate,
  isoWeekday,
  parseISODate,
  toLocalISODate,
} from './dates';

// Tests run with TZ=Europe/Paris (see vite.config.ts), so local and UTC dates can differ.
// In 2026, clocks change on Sunday 29 March (02:00 → 03:00) and Sunday 25 October (03:00 → 02:00).
describe('toLocalISODate', () => {
  it('formats the local calendar date as YYYY-MM-DD', () => {
    expect(toLocalISODate(new Date(2026, 0, 5, 12, 0))).toBe('2026-01-05');
  });

  it('pads months and days', () => {
    expect(toLocalISODate(new Date(2026, 8, 9))).toBe('2026-09-09');
  });

  it('keeps the local day just after midnight, where the UTC date is still the day before', () => {
    const justAfterMidnight = new Date(2026, 2, 1, 0, 30);
    expect(justAfterMidnight.toISOString().slice(0, 10)).toBe('2026-02-28');
    expect(toLocalISODate(justAfterMidnight)).toBe('2026-03-01');
  });

  it('keeps the local day just before midnight', () => {
    expect(toLocalISODate(new Date(2026, 11, 31, 23, 59, 59))).toBe('2026-12-31');
  });

  it('keeps the day across the spring clock change', () => {
    expect(toLocalISODate(new Date(2026, 2, 29, 1, 59))).toBe('2026-03-29');
    expect(toLocalISODate(new Date(2026, 2, 29, 3, 0))).toBe('2026-03-29');
  });

  it('keeps the day across the autumn clock change', () => {
    expect(toLocalISODate(new Date(2026, 9, 25, 2, 30))).toBe('2026-10-25');
    expect(toLocalISODate(new Date(2026, 9, 25, 23, 59))).toBe('2026-10-25');
  });

  it('defaults to now', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 27, 0, 15));
    try {
      expect(toLocalISODate()).toBe('2026-11-27');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('parseISODate', () => {
  it('reads a local day', () => {
    const date = parseISODate('2026-12-01');
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 11, 1]);
  });

  it.each(['2026-12-1', '01/12/2026', '', 'today'])('rejects %j', (day) => {
    expect(() => parseISODate(day)).toThrow();
  });
});

describe('addDays', () => {
  it.each([
    ['2026-12-01', 1, '2026-12-02'],
    ['2026-12-01', -1, '2026-11-30'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-03-28', 1, '2026-03-29'],
    ['2026-03-29', 1, '2026-03-30'],
    ['2026-10-24', 1, '2026-10-25'],
    ['2026-10-25', 1, '2026-10-26'],
    ['2026-10-26', -2, '2026-10-24'],
    ['2026-12-01', 0, '2026-12-01'],
  ])('%s %+i → %s', (day, amount, expected) => {
    expect(addDays(day, amount)).toBe(expected);
  });
});

describe('isoWeekday', () => {
  it.each([
    ['2026-11-30', 1], // Monday
    ['2026-12-01', 2],
    ['2026-12-05', 6],
    ['2026-12-06', 7], // Sunday
    ['2026-03-29', 7], // clock change Sunday
    ['2026-10-25', 7],
  ])('%s → %i', (day, weekday) => {
    expect(isoWeekday(day)).toBe(weekday);
  });
});

describe('French formatting', () => {
  it('formats a long date', () => {
    expect(formatLongDate('2026-12-01', '2026-12-01')).toBe('mardi 1 décembre');
  });

  it('adds the year to a long date from another year', () => {
    expect(formatLongDate('2027-01-04', '2026-12-31')).toBe('lundi 4 janvier 2027');
  });

  it('formats a short date', () => {
    expect(formatShortDate('2026-11-30', '2026-12-01')).toBe('lun. 30 nov.');
  });

  it('capitalizes', () => {
    expect(capitalize('mardi 1 décembre')).toBe('Mardi 1 décembre');
    expect(capitalize('')).toBe('');
  });
});

describe('formatRelativeDay', () => {
  const today = '2026-12-01';

  it.each([
    ['2026-12-01', 'Aujourd’hui'],
    ['2026-11-30', 'Hier'],
    ['2026-12-02', 'Demain'],
    ['2026-11-29', 'Dim. 29 nov.'],
    ['2026-12-08', 'Mar. 8 déc.'],
    ['2025-11-30', 'Dim. 30 nov. 2025'],
  ])('%s → %s', (day, label) => {
    expect(formatRelativeDay(day, today)).toBe(label);
  });

  it('says "Hier" across a month and a year boundary', () => {
    expect(formatRelativeDay('2026-12-31', '2027-01-01')).toBe('Hier');
  });

  it('says "Hier" across the autumn clock change', () => {
    expect(formatRelativeDay('2026-10-25', '2026-10-26')).toBe('Hier');
  });
});
