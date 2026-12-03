import { plural } from './plural';

describe('plural', () => {
  it.each([
    [0, '0 champ'],
    [1, '1 champ'],
    [2, '2 champs'],
    [5, '5 champs'],
  ])('%i → %s', (count, text) => {
    expect(plural(count, 'champ')).toBe(text);
  });

  it('accepts an irregular plural', () => {
    expect(plural(3, 'travail', 'travaux')).toBe('3 travaux');
  });
});
