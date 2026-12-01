/**
 * Fixed color palette for user data (e.g. day profile colors).
 * These are stored as hex codes in the database, so they live here rather than in tokens.css.
 * Each color reaches >= 3:1 against --color-surface (enough for a color dot next to text),
 * and none of them is red ("no pressure").
 * The first one is the database default for `day_profiles.color`.
 */
export const dataPalette = [
  { value: '#2F6F5E', label: 'Sapin' },
  { value: '#2C5A85', label: 'Bleu' },
  { value: '#3E7C8C', label: 'Lagon' },
  { value: '#6B4C9A', label: 'Violet' },
  { value: '#8F4F6E', label: 'Prune' },
  { value: '#8A5A12', label: 'Ocre' },
  { value: '#4F6B2E', label: 'Olive' },
  { value: '#5A5F66', label: 'Ardoise' },
] as const;
