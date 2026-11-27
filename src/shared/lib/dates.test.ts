import { toLocalISODate } from './dates';

// Tests run with TZ=Europe/Paris (see vite.config.ts), so local and UTC dates can differ.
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
