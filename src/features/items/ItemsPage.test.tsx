import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { makeItem } from '@/test/factories';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import { ArchivedItemsPage } from './ArchivedItemsPage';
import type { Item } from './domain';
import { ItemsPage } from './ItemsPage';

const api = vi.hoisted(() => ({
  fetchItems: vi.fn(),
  fetchItemUsage: vi.fn(),
  createItem: vi.fn(),
  updateItem: vi.fn(),
  setItemArchived: vi.fn(),
  deleteItem: vi.fn(),
}));
vi.mock('./api', () => api);

const simpleTask = makeItem({ id: 't1', label: 'Courses' });
const noteTask = makeItem({ id: 't2', label: 'Bilan du soir', note_fields: ['+', '−'] });
const block = makeItem({
  id: 'b1',
  label: 'Bloc projet',
  type: 'block',
  duration_min: 90,
  note_fields: ['Où j’en suis'],
});
const archived = makeItem({ id: 'a1', label: 'Ancien', archived_at: '2026-11-01T10:00:00Z' });

/** A tiny in-memory server for the mocked api. */
function serve(initial: Item[]) {
  let items = [...initial];
  api.fetchItems.mockImplementation(async () => items);
  api.setItemArchived.mockImplementation(async (id: string, value: boolean) => {
    items = items.map((i) =>
      i.id === id ? { ...i, archived_at: value ? '2026-12-01T12:00:00Z' : null } : i,
    );
    return items.find((i) => i.id === id);
  });
  api.deleteItem.mockImplementation(async (id: string) => {
    items = items.filter((i) => i.id !== id);
  });
}

function renderAt(path: string) {
  const Wrapper = createWrapper(createTestQueryClient());
  function Providers({ children }: { children: ReactNode }) {
    return (
      <Wrapper>
        <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
      </Wrapper>
    );
  }
  render(
    <Routes>
      <Route path="/items" element={<ItemsPage />} />
      <Route path="/items/archived" element={<ArchivedItemsPage />} />
    </Routes>,
    { wrapper: Providers },
  );
}

function rowOf(label: string) {
  const list = screen.getByRole('list', { name: 'Items' });
  const button = within(list).getByRole('button', { name: new RegExp(label) });
  return button;
}

beforeEach(() => {
  vi.clearAllMocks();
  api.fetchItemUsage.mockResolvedValue({ hasHistory: false, profileNames: [] });
});

describe('ItemsPage', () => {
  it('shows a loading state, then the active items sorted by label with their indications', async () => {
    serve([simpleTask, noteTask, block, archived]);
    renderAt('/items');
    expect(screen.getByText('Chargement des items…')).toBeInTheDocument();

    const list = await screen.findByRole('list', { name: 'Items' });
    const rows = within(list).getAllByRole('button');
    expect(rows.map((row) => row.textContent)).toEqual([
      'Bilan du soirTâcheNote : 2 champs',
      'Bloc projetBloc1 h 30 · Note : 1 champ',
      'CoursesTâcheSimple',
    ]);
    expect(screen.getByText('3 items')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Items archivés (1)' })).toBeInTheDocument();
  });

  it('shows an empty state with a way to create the first item', async () => {
    serve([]);
    renderAt('/items');
    fireEvent.click(await screen.findByRole('button', { name: 'Créer un item' }));
    expect(screen.getByRole('dialog', { name: 'Nouvel item' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /archivés/ })).not.toBeInTheDocument();
  });

  it('shows a calm error with a retry', async () => {
    api.fetchItems.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    api.fetchItems.mockResolvedValueOnce([simpleTask]);
    renderAt('/items');
    expect(await screen.findByRole('alert')).toHaveTextContent('Pas de connexion');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByRole('list', { name: 'Items' })).toBeInTheDocument();
  });

  it('archives an item from its sheet, and "Annuler" brings it back', async () => {
    serve([simpleTask, block]);
    renderAt('/items');
    await screen.findByRole('list', { name: 'Items' });
    fireEvent.click(rowOf('Courses'));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Archiver' }));

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Courses/ })).not.toBeInTheDocument(),
    );
    expect(await screen.findByText('« Courses » archivé')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(await screen.findByRole('button', { name: /Courses/ })).toBeInTheDocument();
    expect(api.setItemArchived).toHaveBeenLastCalledWith('t1', false);
  });

  it('deletes an item without history, after a confirmation naming its profiles', async () => {
    serve([simpleTask]);
    api.fetchItemUsage.mockResolvedValue({
      hasHistory: false,
      profileNames: ['Semaine', 'Week-end'],
    });
    renderAt('/items');
    await screen.findByRole('list', { name: 'Items' });
    fireEvent.click(rowOf('Courses'));
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement' }));

    const dialog = await screen.findByRole('alertdialog', { name: 'Supprimer « Courses » ?' });
    await waitFor(() =>
      expect(dialog).toHaveTextContent(
        'Il sera supprimé définitivement et retiré des profils : Semaine, Week-end.',
      ),
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(api.deleteItem).toHaveBeenCalledWith('t1'));
    expect(await screen.findByText('« Courses » supprimé')).toBeInTheDocument();
  });

  it('refuses to delete an item with history and offers to archive it', async () => {
    serve([block]);
    api.fetchItemUsage.mockResolvedValue({ hasHistory: true, profileNames: [] });
    renderAt('/items');
    await screen.findByRole('list', { name: 'Items' });
    fireEvent.click(rowOf('Bloc projet'));
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement' }));

    const dialog = await screen.findByRole('alertdialog', {
      name: 'Impossible de supprimer « Bloc projet »',
    });
    expect(within(dialog).queryByRole('button', { name: 'Supprimer' })).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Archiver' }));
    await waitFor(() => expect(api.setItemArchived).toHaveBeenCalledWith('b1', true));
    expect(api.deleteItem).not.toHaveBeenCalled();
  });

  it('keeps an item that could not be archived, with a calm message', async () => {
    serve([simpleTask]);
    api.setItemArchived.mockRejectedValue(new TypeError('Failed to fetch'));
    renderAt('/items');
    await screen.findByRole('list', { name: 'Items' });
    fireEvent.click(rowOf('Courses'));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Archiver' }));
    expect(await screen.findByText(/Pas de connexion/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Courses/ })).toBeInTheDocument();
  });
});

describe('ArchivedItemsPage', () => {
  it('lists archived items and restores one', async () => {
    serve([simpleTask, archived]);
    renderAt('/items/archived');
    const list = await screen.findByRole('list', { name: 'Items archivés' });
    expect(within(list).getByText('Ancien')).toBeInTheDocument();
    expect(within(list).queryByText('Courses')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Restaurer « Ancien »' }));
    await waitFor(() => expect(api.setItemArchived).toHaveBeenCalledWith('a1', false));
    expect(await screen.findByText('« Ancien » restauré')).toBeInTheDocument();
    expect(await screen.findByText('Aucun item archivé')).toBeInTheDocument();
  });

  it('shows an empty state with a way back', async () => {
    serve([simpleTask]);
    renderAt('/items/archived');
    expect(await screen.findByText('Aucun item archivé')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Retour aux items' }));
    expect(await screen.findByRole('list', { name: 'Items' })).toBeInTheDocument();
  });
});
