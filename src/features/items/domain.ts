/**
 * Item library rules (pure functions, no React, no Supabase).
 * See docs/mvp-plan.md, Lot 2.
 */
import { formatMinutes } from '@/shared/lib/duration';
import { plural } from '@/shared/lib/plural';
import type { Tables, TablesInsert } from '@/types/database';

export type Item = Tables<'items'>;
export type ItemType = Item['type'];

export const LABEL_MAX = 200;
export const NOTE_FIELD_MAX = 60;
export const NOTE_FIELDS_MAX = 5;

export type ValidationMode = 'simple' | 'note';

/** What the item form edits. `noteFields` keeps what is typed, even in "simple" mode. */
export interface ItemFormValues {
  label: string;
  type: ItemType;
  /** Indicative duration in minutes (blocks only); null when empty. */
  durationMin: number | null;
  validation: ValidationMode;
  noteFields: string[];
}

export interface ItemFormErrors {
  label?: string;
  durationMin?: string;
  /** Error about the list as a whole (e.g. no field). */
  noteFields?: string;
  /** Per-field errors, same indexes as `noteFields`. */
  noteFieldItems?: (string | undefined)[];
}

/** Trims and collapses repeated spaces: "  Bloc   projet " → "Bloc projet". */
export function normalizeText(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

export function emptyItemForm(): ItemFormValues {
  return { label: '', type: 'task', durationMin: null, validation: 'simple', noteFields: [''] };
}

export function itemToForm(item: Item): ItemFormValues {
  const hasNote = item.note_fields.length > 0;
  return {
    label: item.label,
    type: item.type,
    durationMin: item.duration_min,
    validation: hasNote ? 'note' : 'simple',
    noteFields: hasNote ? [...item.note_fields] : [''],
  };
}

export function validateItemForm(values: ItemFormValues): ItemFormErrors {
  const errors: ItemFormErrors = {};
  const label = normalizeText(values.label);
  if (label === '') errors.label = 'Donne un libellé à cet item.';
  else if (label.length > LABEL_MAX) {
    errors.label = `Le libellé fait ${label.length} caractères, ${LABEL_MAX} au maximum.`;
  }

  if (values.type === 'block' && values.durationMin !== null && values.durationMin <= 0) {
    errors.durationMin = 'La durée doit être supérieure à 0, ou laisse-la vide.';
  }

  if (values.validation === 'note') {
    if (values.noteFields.length === 0) {
      errors.noteFields = 'Ajoute au moins un champ de note.';
    } else if (values.noteFields.length > NOTE_FIELDS_MAX) {
      errors.noteFields = `${NOTE_FIELDS_MAX} champs de note au maximum.`;
    }
    const itemErrors = values.noteFields.map((field) => {
      const text = normalizeText(field);
      if (text === '') return 'Donne un intitulé à ce champ, ou retire-le.';
      if (text.length > NOTE_FIELD_MAX) {
        return `L’intitulé fait ${text.length} caractères, ${NOTE_FIELD_MAX} au maximum.`;
      }
      return undefined;
    });
    if (itemErrors.some(Boolean)) errors.noteFieldItems = itemErrors;
  }
  return errors;
}

export function hasErrors(errors: ItemFormErrors): boolean {
  return Boolean(
    errors.label || errors.durationMin || errors.noteFields || errors.noteFieldItems?.some(Boolean),
  );
}

/** The columns to save. A task never keeps a duration; "simple" validation has no note field. */
export function formToItemFields(
  values: ItemFormValues,
): Pick<TablesInsert<'items'>, 'label' | 'type' | 'duration_min' | 'note_fields'> {
  return {
    label: normalizeText(values.label),
    type: values.type,
    duration_min: values.type === 'block' ? values.durationMin : null,
    note_fields: values.validation === 'note' ? values.noteFields.map(normalizeText) : [],
  };
}

/** The type can change only while the item has no history (checks or block sessions). */
export function canChangeType(hasHistory: boolean): boolean {
  return !hasHistory;
}

export const TYPE_LOCKED_MESSAGE =
  'Cet item a déjà un historique. Crée un nouvel item pour changer de type.';

/** Active items (not archived), sorted by label. */
export function activeItems(items: readonly Item[]): Item[] {
  return sortByLabel(items.filter((item) => item.archived_at === null));
}

/** Archived items, sorted by label. */
export function archivedItems(items: readonly Item[]): Item[] {
  return sortByLabel(items.filter((item) => item.archived_at !== null));
}

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

export function sortByLabel(items: readonly Item[]): Item[] {
  return [...items].sort((a, b) => collator.compare(a.label, b.label) || a.id.localeCompare(b.id));
}

/** Another item (active or archived) already uses this label, ignoring case and accents. */
export function findDuplicateLabel(
  items: readonly Item[],
  label: string,
  excludeId?: string,
): Item | undefined {
  const wanted = normalizeText(label);
  if (wanted === '') return undefined;
  return items.find((item) => item.id !== excludeId && collator.compare(item.label, wanted) === 0);
}

export function typeLabel(type: ItemType): string {
  return type === 'block' ? 'Bloc' : 'Tâche';
}

/** "Simple" or "Note : 2 champs". */
export function validationSummary(noteFields: readonly string[]): string {
  return noteFields.length === 0 ? 'Simple' : `Note : ${plural(noteFields.length, 'champ')}`;
}

/** Details shown under an item's label, e.g. ["1 h 30", "Note : 1 champ"]. */
export function itemDetails(item: Pick<Item, 'type' | 'duration_min' | 'note_fields'>): string[] {
  const details: string[] = [];
  if (item.type === 'block' && item.duration_min !== null) {
    details.push(formatMinutes(item.duration_min));
  }
  details.push(validationSummary(item.note_fields));
  return details;
}

/** Moves the element at `index` by `offset` (−1 = up, +1 = down); unchanged at the edges. */
export function moveInList<T>(list: readonly T[], index: number, offset: -1 | 1): T[] {
  const target = index + offset;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return [...list];
  const next = [...list];
  [next[index], next[target]] = [next[target] as T, next[index] as T];
  return next;
}
