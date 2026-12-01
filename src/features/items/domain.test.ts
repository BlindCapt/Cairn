import {
  activeItems,
  archivedItems,
  canChangeType,
  emptyItemForm,
  findDuplicateLabel,
  formToItemFields,
  hasErrors,
  itemDetails,
  itemToForm,
  LABEL_MAX,
  moveInList,
  normalizeText,
  NOTE_FIELD_MAX,
  NOTE_FIELDS_MAX,
  validateItemForm,
  validationSummary,
  type Item,
  type ItemFormValues,
} from './domain';

function item(overrides: Partial<Item> = {}): Item {
  return {
    id: overrides.id ?? 'id-1',
    user_id: 'user-1',
    label: 'Sport',
    type: 'task',
    duration_min: null,
    note_fields: [],
    archived_at: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

function form(overrides: Partial<ItemFormValues> = {}): ItemFormValues {
  return { ...emptyItemForm(), label: 'Sport', ...overrides };
}

describe('normalizeText', () => {
  it('trims and collapses spaces', () => {
    expect(normalizeText('  Bloc   projet \n')).toBe('Bloc projet');
  });
});

describe('validateItemForm', () => {
  it('accepts a simple task', () => {
    expect(hasErrors(validateItemForm(form()))).toBe(false);
  });

  it.each(['', '   '])('requires a label (%j)', (label) => {
    expect(validateItemForm(form({ label })).label).toBe('Donne un libellé à cet item.');
  });

  it('accepts 200 characters, refuses 201 (after trimming)', () => {
    expect(validateItemForm(form({ label: `  ${'a'.repeat(LABEL_MAX)}  ` })).label).toBeUndefined();
    expect(validateItemForm(form({ label: 'a'.repeat(LABEL_MAX + 1) })).label).toMatch(/201/);
  });

  it('accepts a block without duration, refuses a zero duration', () => {
    expect(
      validateItemForm(form({ type: 'block', durationMin: null })).durationMin,
    ).toBeUndefined();
    expect(validateItemForm(form({ type: 'block', durationMin: 0 })).durationMin).toMatch(
      /supérieure à 0/,
    );
    expect(validateItemForm(form({ type: 'block', durationMin: 90 })).durationMin).toBeUndefined();
  });

  it('ignores the duration of a task (it will be cleared)', () => {
    expect(validateItemForm(form({ type: 'task', durationMin: 0 })).durationMin).toBeUndefined();
  });

  it('requires at least one note field in note mode', () => {
    const errors = validateItemForm(form({ validation: 'note', noteFields: [] }));
    expect(errors.noteFields).toBe('Ajoute au moins un champ de note.');
    expect(hasErrors(errors)).toBe(true);
  });

  it('refuses more than 5 note fields', () => {
    const noteFields = Array.from({ length: NOTE_FIELDS_MAX + 1 }, (_, i) => `Champ ${i}`);
    expect(validateItemForm(form({ validation: 'note', noteFields })).noteFields).toMatch(/5/);
  });

  it('flags each empty or too long note field at its index', () => {
    const errors = validateItemForm(
      form({
        validation: 'note',
        noteFields: ['Ce qui a marché', '  ', 'x'.repeat(NOTE_FIELD_MAX + 1)],
      }),
    );
    expect(errors.noteFieldItems?.[0]).toBeUndefined();
    expect(errors.noteFieldItems?.[1]).toMatch(/intitulé/);
    expect(errors.noteFieldItems?.[2]).toMatch(/61/);
  });

  it('ignores note fields in simple mode', () => {
    expect(hasErrors(validateItemForm(form({ validation: 'simple', noteFields: [''] })))).toBe(
      false,
    );
  });
});

describe('formToItemFields', () => {
  it('saves a block with its duration and normalized note fields', () => {
    expect(
      formToItemFields(
        form({
          label: ' Bloc  projet ',
          type: 'block',
          durationMin: 90,
          validation: 'note',
          noteFields: [' Où j’en suis '],
        }),
      ),
    ).toEqual({
      label: 'Bloc projet',
      type: 'block',
      duration_min: 90,
      note_fields: ['Où j’en suis'],
    });
  });

  it('clears the duration when a block becomes a task', () => {
    expect(formToItemFields(form({ type: 'task', durationMin: 90 })).duration_min).toBeNull();
  });

  it('clears note fields when the validation becomes simple', () => {
    expect(
      formToItemFields(form({ validation: 'simple', noteFields: ['A', 'B'] })).note_fields,
    ).toEqual([]);
  });
});

describe('itemToForm', () => {
  it('prefills the form from an item with note fields', () => {
    expect(itemToForm(item({ type: 'block', duration_min: 45, note_fields: ['A', 'B'] }))).toEqual({
      label: 'Sport',
      type: 'block',
      durationMin: 45,
      validation: 'note',
      noteFields: ['A', 'B'],
    });
  });

  it('starts with one empty note field for a simple item', () => {
    expect(itemToForm(item())).toMatchObject({ validation: 'simple', noteFields: [''] });
  });
});

describe('canChangeType', () => {
  it('allows a type change only without history', () => {
    expect(canChangeType(false)).toBe(true);
    expect(canChangeType(true)).toBe(false);
  });
});

describe('lists', () => {
  const items = [
    item({ id: '1', label: 'zumba' }),
    item({ id: '2', label: 'Écriture' }),
    item({ id: '3', label: 'apéro', archived_at: '2026-12-01T10:00:00Z' }),
    item({ id: '4', label: 'Bloc 10' }),
    item({ id: '5', label: 'Bloc 2' }),
  ];

  it('keeps active items, sorted by label (French order, numbers in order)', () => {
    expect(activeItems(items).map((i) => i.label)).toEqual([
      'Bloc 2',
      'Bloc 10',
      'Écriture',
      'zumba',
    ]);
  });

  it('keeps archived items apart', () => {
    expect(archivedItems(items).map((i) => i.id)).toEqual(['3']);
  });
});

describe('findDuplicateLabel', () => {
  const items = [
    item({ id: '1', label: 'Écriture' }),
    item({ id: '2', label: 'Sport', archived_at: '2026-11-01' }),
  ];

  it('finds a duplicate, ignoring case, accents and extra spaces', () => {
    expect(findDuplicateLabel(items, '  ecriture ')?.id).toBe('1');
  });

  it('includes archived items', () => {
    expect(findDuplicateLabel(items, 'sport')?.id).toBe('2');
  });

  it('ignores the item being edited and empty labels', () => {
    expect(findDuplicateLabel(items, 'Écriture', '1')).toBeUndefined();
    expect(findDuplicateLabel(items, '  ')).toBeUndefined();
  });
});

describe('summaries', () => {
  it.each([
    [[], 'Simple'],
    [['A'], 'Note : 1 champ'],
    [['A', 'B'], 'Note : 2 champs'],
  ])('validation %j → %s', (fields, text) => {
    expect(validationSummary(fields)).toBe(text);
  });

  it('shows the duration of a block', () => {
    expect(itemDetails(item({ type: 'block', duration_min: 90, note_fields: ['A'] }))).toEqual([
      '1 h 30',
      'Note : 1 champ',
    ]);
  });

  it('shows no duration for a block without one, nor for a task', () => {
    expect(itemDetails(item({ type: 'block' }))).toEqual(['Simple']);
    expect(itemDetails(item())).toEqual(['Simple']);
  });
});

describe('moveInList', () => {
  it('moves up and down', () => {
    expect(moveInList(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveInList(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
  });

  it('does nothing at the edges', () => {
    expect(moveInList(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(moveInList(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
    expect(moveInList(['a'], 5, 1)).toEqual(['a']);
  });
});
