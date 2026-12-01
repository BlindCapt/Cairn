import {
  digitsOnly,
  formatMinutes,
  minutesToParts,
  partsToMinutes,
  splitMinutes,
} from './duration';

describe('splitMinutes', () => {
  it.each([
    [0, 0, 0],
    [45, 0, 45],
    [60, 1, 0],
    [90, 1, 30],
    [605, 10, 5],
  ])('%i min → %i h %i', (total, hours, minutes) => {
    expect(splitMinutes(total)).toEqual({ hours, minutes });
  });

  it('clamps negative values and rounds fractions', () => {
    expect(splitMinutes(-5)).toEqual({ hours: 0, minutes: 0 });
    expect(splitMinutes(29.6)).toEqual({ hours: 0, minutes: 30 });
  });
});

describe('partsToMinutes', () => {
  it('returns null when both parts are empty', () => {
    expect(partsToMinutes('', '')).toBeNull();
  });

  it.each([
    ['1', '30', 90],
    ['1', '', 60],
    ['', '45', 45],
    ['0', '0', 0],
    ['', '90', 90],
    ['2 h', '05', 125],
  ])('%s h %s → %i min', (hours, minutes, total) => {
    expect(partsToMinutes(hours, minutes)).toBe(total);
  });
});

describe('minutesToParts', () => {
  it.each([
    [null, '', ''],
    [90, '1', '30'],
    [60, '1', ''],
    [45, '', '45'],
    [0, '', '0'],
  ])('%s → "%s" h "%s" min', (total, hours, minutes) => {
    expect(minutesToParts(total)).toEqual({ hours, minutes });
  });

  it('round-trips with partsToMinutes', () => {
    for (const total of [0, 5, 59, 60, 61, 90, 600]) {
      const { hours, minutes } = minutesToParts(total);
      expect(partsToMinutes(hours, minutes)).toBe(total);
    }
  });
});

describe('formatMinutes', () => {
  it.each([
    [45, '45 min'],
    [60, '1 h'],
    [90, '1 h 30'],
    [65, '1 h 05'],
    [0, '0 min'],
  ])('%i → %s', (total, text) => {
    expect(formatMinutes(total)).toBe(text);
  });
});

describe('digitsOnly', () => {
  it('keeps digits only', () => {
    expect(digitsOnly(' 1,5 h ')).toBe('15');
  });
});
