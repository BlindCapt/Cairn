/**
 * "1 champ", "2 champs", "0 champ" (French: 0 and 1 take the singular).
 * `pluralForm` defaults to the singular + "s".
 */
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${Math.abs(count) < 2 ? singular : pluralForm}`;
}
