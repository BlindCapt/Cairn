import { buildNote, filledEntries, isNoteEmpty, noteToJson, parseNote } from './notes';

describe('buildNote', () => {
  it('copies the labels with the trimmed values (frozen copy)', () => {
    expect(buildNote(['+ Ce qui a marché', '− Ce qui a coincé'], ['  Sport fait ', ''])).toEqual([
      { label: '+ Ce qui a marché', value: 'Sport fait' },
      { label: '− Ce qui a coincé', value: '' },
    ]);
  });

  it('fills missing values with empty strings', () => {
    expect(buildNote(['A', 'B'], ['x'])).toEqual([
      { label: 'A', value: 'x' },
      { label: 'B', value: '' },
    ]);
  });
});

describe('isNoteEmpty', () => {
  it('is empty when every value is blank', () => {
    expect(isNoteEmpty(['', '  '])).toBe(true);
    expect(isNoteEmpty([])).toBe(true);
    expect(isNoteEmpty(['', 'x'])).toBe(false);
  });
});

describe('parseNote', () => {
  it('reads a stored note', () => {
    expect(parseNote([{ label: 'A', value: 'b' }])).toEqual([{ label: 'A', value: 'b' }]);
  });

  it.each([null, undefined, 'text', 3, {}, [], [{ label: 1, value: 'x' }], [null]])(
    'gives null for %j',
    (json) => {
      expect(parseNote(json as never)).toBeNull();
    },
  );

  it('round-trips with noteToJson', () => {
    const note = buildNote(['A'], ['b']);
    expect(parseNote(noteToJson(note))).toEqual(note);
  });
});

describe('filledEntries', () => {
  it('keeps entries with a value', () => {
    expect(
      filledEntries([
        { label: 'A', value: 'x' },
        { label: 'B', value: ' ' },
      ]),
    ).toEqual([{ label: 'A', value: 'x' }]);
    expect(filledEntries(null)).toEqual([]);
  });
});
