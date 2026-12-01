import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { makeItem } from '@/test/factories';
import { createWrapper } from '@/test/queryWrapper';
import { ItemFormSheet } from './ItemFormSheet';
import type { Item } from './domain';

const api = vi.hoisted(() => ({
  fetchItems: vi.fn(),
  fetchItemUsage: vi.fn(),
  createItem: vi.fn(),
  updateItem: vi.fn(),
  setItemArchived: vi.fn(),
  deleteItem: vi.fn(),
}));
vi.mock('./api', () => api);

function renderSheet(props: { item?: Item; items?: Item[] } = {}) {
  const onClose = vi.fn();
  render(<ItemFormSheet open items={props.items ?? []} item={props.item} onClose={onClose} />, {
    wrapper: createWrapper(),
  });
  return { onClose };
}

function type(label: string | RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

const submitLabel = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  vi.clearAllMocks();
  api.fetchItems.mockResolvedValue([]);
  api.fetchItemUsage.mockResolvedValue({ hasHistory: false, profileNames: [] });
  api.createItem.mockImplementation(async (fields) => makeItem({ id: 'new', ...fields }));
  api.updateItem.mockImplementation(async (id, fields) => makeItem({ id, ...fields }));
});

describe('ItemFormSheet — creation', () => {
  it('creates a block of 1 h 30 with 2 note fields', async () => {
    const { onClose } = renderSheet();
    expect(screen.getByLabelText('Libellé')).toHaveFocus();
    type('Libellé', '  Bloc   projet ');
    fireEvent.click(screen.getByRole('radio', { name: 'Bloc' }));
    type('Heures', '1');
    type('Minutes', '30');
    fireEvent.click(screen.getByRole('radio', { name: 'Demander une note' }));
    type('Champ 1', 'Où j’en suis');
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un champ' }));
    type('Champ 2', 'Prochaine étape');
    fireEvent.click(submitLabel('Créer'));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.createItem).toHaveBeenCalledWith({
      label: 'Bloc projet',
      type: 'block',
      duration_min: 90,
      note_fields: ['Où j’en suis', 'Prochaine étape'],
    });
    expect(screen.getByRole('status')).toHaveTextContent('Item créé');
  });

  it('creates a simple task', async () => {
    const { onClose } = renderSheet();
    type('Libellé', 'Sport');
    fireEvent.click(submitLabel('Créer'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.createItem).toHaveBeenCalledWith({
      label: 'Sport',
      type: 'task',
      duration_min: null,
      note_fields: [],
    });
  });

  it('shows errors next to the fields, focuses the first one and keeps what was typed', async () => {
    renderSheet();
    fireEvent.click(screen.getByRole('radio', { name: 'Bloc' }));
    type('Minutes', '0');
    fireEvent.click(screen.getByRole('radio', { name: 'Demander une note' }));
    fireEvent.click(submitLabel('Créer'));

    const label = screen.getByLabelText('Libellé');
    expect(label).toHaveAccessibleDescription('Donne un libellé à cet item.');
    await waitFor(() => expect(label).toHaveFocus());
    expect(screen.getByLabelText('Champ 1')).toHaveAccessibleDescription(
      'Donne un intitulé à ce champ, ou retire-le.',
    );
    expect(screen.getByText(/La durée doit être supérieure à 0/)).toBeInTheDocument();
    expect(screen.getByLabelText('Minutes')).toHaveValue('0');
    expect(api.createItem).not.toHaveBeenCalled();
  });

  it('removes the error as soon as the field is fixed', () => {
    renderSheet();
    fireEvent.click(submitLabel('Créer'));
    expect(screen.getByText('Donne un libellé à cet item.')).toBeInTheDocument();
    type('Libellé', 'Sport');
    expect(screen.queryByText('Donne un libellé à cet item.')).not.toBeInTheDocument();
  });

  it('keeps the sheet open with the input when saving fails', async () => {
    api.createItem.mockRejectedValue(new TypeError('Failed to fetch'));
    const { onClose } = renderSheet();
    type('Libellé', 'Sport');
    fireEvent.click(submitLabel('Créer'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Pas de connexion');
    expect(screen.getByLabelText('Libellé')).toHaveValue('Sport');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('warns softly about a duplicate label, without blocking', async () => {
    const { onClose } = renderSheet({ items: [makeItem({ label: 'Écriture' })] });
    type('Libellé', 'ecriture');
    expect(screen.getByLabelText('Libellé')).toHaveAccessibleDescription(
      'Un item s’appelle déjà « Écriture ». Tu peux quand même créer celui-ci.',
    );
    fireEvent.click(submitLabel('Créer'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('manages note fields: up to 5, move and remove', () => {
    renderSheet();
    fireEvent.click(screen.getByRole('radio', { name: 'Demander une note' }));
    const add = screen.getByRole('button', { name: 'Ajouter un champ' });
    for (let i = 0; i < 4; i += 1) fireEvent.click(add);
    expect(add).toBeDisabled();
    expect(screen.getByText('5 champs au maximum.')).toBeInTheDocument();

    type('Champ 1', 'A');
    type('Champ 2', 'B');
    fireEvent.click(screen.getByRole('button', { name: 'Descendre le champ 1' }));
    expect(screen.getByLabelText('Champ 1')).toHaveValue('B');
    expect(screen.getByLabelText('Champ 2')).toHaveValue('A');
    expect(screen.getByRole('button', { name: 'Monter le champ 1' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Retirer le champ 1' }));
    expect(screen.getByLabelText('Champ 1')).toHaveValue('A');
    expect(add).toBeEnabled();
  });
});

describe('ItemFormSheet — edition', () => {
  const block = makeItem({
    id: 'b1',
    label: 'Bloc projet',
    type: 'block',
    duration_min: 90,
    note_fields: ['Où j’en suis'],
  });

  it('is prefilled', () => {
    renderSheet({ item: block });
    expect(screen.getByRole('dialog', { name: 'Modifier l’item' })).toBeInTheDocument();
    expect(screen.getByLabelText('Libellé')).toHaveValue('Bloc projet');
    expect(screen.getByRole('radio', { name: 'Bloc' })).toBeChecked();
    expect(screen.getByLabelText('Heures')).toHaveValue('1');
    expect(screen.getByLabelText('Champ 1')).toHaveValue('Où j’en suis');
  });

  it('locks the type of an item with history', async () => {
    api.fetchItemUsage.mockResolvedValue({ hasHistory: true, profileNames: [] });
    renderSheet({ item: block });
    expect(
      await screen.findByText(
        'Cet item a déjà un historique. Crée un nouvel item pour changer de type.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Tâche' })).toBeDisabled();
  });

  it('keeps the type locked while the history is unknown', () => {
    api.fetchItemUsage.mockReturnValue(new Promise(() => {}));
    renderSheet({ item: block });
    expect(screen.getByRole('radio', { name: 'Tâche' })).toBeDisabled();
  });

  it('turns a block without history into a task and clears its duration', async () => {
    const { onClose } = renderSheet({ item: block });
    const task = screen.getByRole('radio', { name: 'Tâche' });
    await waitFor(() => expect(task).toBeEnabled());
    fireEvent.click(task);
    fireEvent.click(screen.getByRole('radio', { name: 'Cocher suffit' }));
    fireEvent.click(submitLabel('Enregistrer'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.updateItem).toHaveBeenCalledWith('b1', {
      label: 'Bloc projet',
      type: 'task',
      duration_min: null,
      note_fields: [],
    });
    expect(screen.getByRole('status')).toHaveTextContent('Modifications enregistrées');
  });

  it('lets the note fields of an item with history change', async () => {
    api.fetchItemUsage.mockResolvedValue({ hasHistory: true, profileNames: [] });
    const { onClose } = renderSheet({ item: block });
    await screen.findByText(/déjà un historique/);
    type('Champ 1', 'Prochaine étape');
    fireEvent.click(submitLabel('Enregistrer'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.updateItem).toHaveBeenCalledWith(
      'b1',
      expect.objectContaining({ type: 'block', note_fields: ['Prochaine étape'] }),
    );
  });

  it('offers archive and delete', () => {
    const onArchive = vi.fn();
    const onDelete = vi.fn();
    render(
      <ItemFormSheet
        open
        item={block}
        items={[]}
        onClose={() => {}}
        onArchive={onArchive}
        onDelete={onDelete}
      />,
      { wrapper: createWrapper() },
    );
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Archiver' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer définitivement' }));
    expect(onArchive).toHaveBeenCalledWith(block);
    expect(onDelete).toHaveBeenCalledWith(block);
  });
});
