import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ToastProvider } from '@/shared/ui';
import { makeItem, makeLink } from '@/test/factories';
import type { TodayTask } from './domain';
import { TaskRow } from './TaskRow';

function task(overrides: Partial<TodayTask> = {}): TodayTask {
  return {
    link: makeLink({ cue: 'après le déjeuner' }),
    item: makeItem({ label: 'Balade' }),
    check: null,
    note: null,
    ...overrides,
  };
}

const done = {
  id: 'c1',
  user_id: 'u',
  item_id: 'item-1',
  day: '2026-12-01',
  note: null,
  checked_at: '2026-12-01T09:00:00Z',
};

function renderRow(t: TodayTask) {
  const handlers = {
    onCheck: vi.fn(async () => undefined),
    onUncheck: vi.fn(async () => undefined),
    onNoteChange: vi.fn(async () => undefined),
  };
  render(
    <ToastProvider>
      <ul>
        <TaskRow task={t} {...handlers} />
      </ul>
    </ToastProvider>,
  );
  return handlers;
}

describe('TaskRow — simple task', () => {
  it('shows a calm message when a quick check fails', async () => {
    const { onCheck } = renderRow(task());
    onCheck.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    fireEvent.click(screen.getByRole('checkbox'));
    expect(await screen.findByText(/Pas de connexion/)).toBeInTheDocument();
  });

  it('shows the label with its cue, and checks without a note', () => {
    const { onCheck } = renderRow(task());
    const box = screen.getByRole('checkbox', { name: 'Balade' });
    expect(box).toHaveAccessibleDescription('après le déjeuner');
    fireEvent.click(box);
    expect(onCheck).toHaveBeenCalledWith(null);
  });

  it('unchecks at once when there is no note', () => {
    const { onUncheck } = renderRow(task({ check: done }));
    expect(screen.getByRole('checkbox')).toBeChecked();
    fireEvent.click(screen.getByRole('checkbox'));
    expect(onUncheck).toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});

describe('TaskRow — task with a note', () => {
  const bilan = makeItem({
    label: 'Bilan du soir',
    note_fields: ['+ Ce qui a marché', '− Ce qui a coincé'],
  });

  it('opens the note sheet instead of checking, then checks with the frozen note', () => {
    const { onCheck } = renderRow(task({ item: bilan }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Bilan du soir' }));
    expect(onCheck).not.toHaveBeenCalled();
    expect(screen.getByRole('checkbox')).not.toBeChecked();

    const sheet = screen.getByRole('dialog', { name: 'Bilan du soir' });
    expect(within(sheet).getByLabelText('+ Ce qui a marché')).toHaveFocus();
    fireEvent.change(within(sheet).getByLabelText('+ Ce qui a marché'), {
      target: { value: ' Sport fait ' },
    });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Valider' }));
    expect(onCheck).toHaveBeenCalledWith([
      { label: '+ Ce qui a marché', value: 'Sport fait' },
      { label: '− Ce qui a coincé', value: '' },
    ]);
  });

  it('keeps the sheet open with the typed note when saving fails', async () => {
    const { onCheck } = renderRow(task({ item: bilan }));
    onCheck.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    fireEvent.click(screen.getByRole('checkbox'));
    const sheet = screen.getByRole('dialog');
    fireEvent.change(within(sheet).getByLabelText('+ Ce qui a marché'), {
      target: { value: 'Sport fait' },
    });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Valider' }));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('Pas de connexion');
    expect(within(sheet).getByLabelText('+ Ce qui a marché')).toHaveValue('Sport fait');
    // Network back: validating again works and closes the sheet.
    fireEvent.click(within(sheet).getByRole('button', { name: 'Valider' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('"Annuler" checks nothing', () => {
    const { onCheck } = renderRow(task({ item: bilan }));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Annuler' }));
    expect(onCheck).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('asks "Valider sans note ?" when every field is empty', () => {
    const { onCheck } = renderRow(task({ item: bilan }));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Valider' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Valider sans note ?' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Annuler' }));
    expect(onCheck).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Bilan du soir' })).toBeInTheDocument();

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Valider' }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider sans note' }));
    expect(onCheck).toHaveBeenCalledWith(null);
  });

  const note = [
    { label: '+ Ce qui a marché', value: 'Sport fait' },
    { label: '− Ce qui a coincé', value: '' },
  ];

  it('shows the filled note entries under the task', () => {
    renderRow(task({ item: bilan, check: done, note }));
    expect(screen.getByText('+ Ce qui a marché')).toBeInTheDocument();
    expect(screen.getByText('Sport fait')).toBeInTheDocument();
    expect(screen.queryByText('− Ce qui a coincé')).not.toBeInTheDocument();
  });

  it('edits the note with its frozen labels, even if the item’s fields changed', () => {
    const renamed = { ...bilan, note_fields: ['Autre champ'] };
    const { onNoteChange } = renderRow(task({ item: renamed, check: done, note }));
    fireEvent.click(screen.getByRole('button', { name: 'Modifier la note de « Bilan du soir »' }));
    const sheet = screen.getByRole('dialog');
    expect(within(sheet).getByLabelText('+ Ce qui a marché')).toHaveValue('Sport fait');
    fireEvent.change(within(sheet).getByLabelText('− Ce qui a coincé'), {
      target: { value: 'Fatigue' },
    });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Enregistrer' }));
    expect(onNoteChange).toHaveBeenCalledWith([
      { label: '+ Ce qui a marché', value: 'Sport fait' },
      { label: '− Ce qui a coincé', value: 'Fatigue' },
    ]);
  });

  it('asks for confirmation before unchecking a task with a note', () => {
    const { onUncheck } = renderRow(task({ item: bilan, check: done, note }));
    fireEvent.click(screen.getByRole('checkbox'));
    const confirm = screen.getByRole('alertdialog', { name: 'Décocher « Bilan du soir » ?' });
    expect(confirm).toHaveTextContent('Sa note sera perdue.');
    fireEvent.click(within(confirm).getByRole('button', { name: 'Annuler' }));
    expect(onUncheck).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Décocher' }));
    expect(onUncheck).toHaveBeenCalled();
  });

  it('offers to add a note to a task validated without one', () => {
    renderRow(task({ item: bilan, check: done, note: null }));
    expect(
      screen.getByRole('button', { name: 'Ajouter la note de « Bilan du soir »' }),
    ).toBeInTheDocument();
  });
});
