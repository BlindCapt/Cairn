import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { makeItem, makeLink, makeProfile } from '@/test/factories';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import { ProfileEditPage } from './ProfileEditPage';
import { createApis, serve, type ServerData } from './testServer';

// The mock factories run when the page imports the data layers, before any test.
const apis = vi.hoisted(() => ({ current: null as null | ReturnType<typeof createApis> }));
vi.mock('./api', async () => {
  const { createApis: create } = await import('./testServer');
  apis.current ??= create();
  return apis.current.profilesApi;
});
vi.mock('@/features/items/api', async () => {
  const { createApis: create } = await import('./testServer');
  apis.current ??= create();
  return apis.current.itemsApi;
});

function getApis() {
  if (!apis.current) throw new Error('apis not ready');
  return apis.current;
}

const semaine = makeProfile({ id: 'p1', name: 'Semaine' });
const weekend = makeProfile({ id: 'p2', name: 'Week-end', position: 20 });
const sport = makeItem({ id: 'i1', label: 'Sport' });
const courses = makeItem({ id: 'i2', label: 'Courses' });
const lecture = makeItem({ id: 'i3', label: 'Lecture' });

function baseData(): ServerData {
  return {
    items: [sport, courses, lecture],
    profiles: [semaine, weekend],
    links: [
      makeLink({
        id: 'l1',
        profile_id: 'p1',
        item_id: 'i1',
        level: 'minimum',
        position: 10,
        cue: 'après le déjeuner',
      }),
      makeLink({ id: 'l2', profile_id: 'p1', item_id: 'i2', level: 'bonus', position: 20 }),
      makeLink({
        id: 'l3',
        profile_id: 'p2',
        item_id: 'i1',
        level: 'bonus',
        position: 10,
        cue: 'le matin',
      }),
    ],
    week: [
      { weekday: 1, profile_id: 'p1', user_id: 'user-1' },
      { weekday: 2, profile_id: 'p1', user_id: 'user-1' },
    ],
  };
}

function renderAt(profileId: string, data: ServerData = baseData()) {
  const db = serve(getApis(), data);
  const Wrapper = createWrapper(createTestQueryClient());
  function Providers({ children }: { children: ReactNode }) {
    return (
      <Wrapper>
        <MemoryRouter initialEntries={[`/profiles/${profileId}`]}>{children}</MemoryRouter>
      </Wrapper>
    );
  }
  render(
    <Routes>
      <Route path="/profiles" element={<p>Liste des profils</p>} />
      <Route path="/profiles/:profileId" element={<ProfileEditPage />} />
    </Routes>,
    { wrapper: Providers },
  );
  return db;
}

async function itemList() {
  return screen.findByRole('list', { name: 'Items du profil' });
}

function itemOrder(list: HTMLElement) {
  return within(list)
    .getAllByRole('listitem')
    .map((li) => li.querySelector('span')?.textContent);
}

beforeEach(() => vi.clearAllMocks());

describe('ProfileEditPage', () => {
  it('shows the profile’s items in order, each with its own level and cue', async () => {
    renderAt('p1');
    const list = await itemList();
    expect(itemOrder(list)).toEqual(['Sport', 'Courses']);
    expect(screen.getByRole('radio', { name: 'Minimum', checked: true })).toBeInTheDocument();
    expect(within(list).getAllByLabelText('Repère (facultatif)')[0]).toHaveValue(
      'après le déjeuner',
    );
    expect(screen.getByText('1 item dans la journée minimum')).toBeInTheDocument();
    expect(screen.getByLabelText('Nom du profil')).toHaveValue('Semaine');
  });

  it('keeps settings per profile: the same item is bonus with another cue elsewhere', async () => {
    renderAt('p2');
    const list = await itemList();
    expect(itemOrder(list)).toEqual(['Sport']);
    expect(within(list).getByRole('radio', { name: 'Bonus' })).toBeChecked();
    expect(within(list).getByLabelText('Repère (facultatif)')).toHaveValue('le matin');
  });

  it('changes the level of an item in this profile', async () => {
    const db = renderAt('p1');
    const list = await itemList();
    const coursesCard = within(list).getAllByRole('listitem')[1] as HTMLElement;
    fireEvent.click(within(coursesCard).getByRole('radio', { name: 'Minimum' }));
    await waitFor(() => expect(db.links.find((l) => l.id === 'l2')?.level).toBe('minimum'));
    expect(await screen.findByText('2 items dans la journée minimum')).toBeInTheDocument();
  });

  it('saves a normalized cue when leaving the field, empty meaning none', async () => {
    const db = renderAt('p1');
    const list = await itemList();
    const cues = within(list).getAllByLabelText('Repère (facultatif)');
    fireEvent.change(cues[1] as HTMLElement, { target: { value: '  en   rentrant ' } });
    fireEvent.blur(cues[1] as HTMLElement);
    await waitFor(() => expect(db.links.find((l) => l.id === 'l2')?.cue).toBe('en rentrant'));

    const first = within(list).getAllByLabelText('Repère (facultatif)')[0] as HTMLElement;
    fireEvent.change(first, { target: { value: '   ' } });
    fireEvent.blur(first);
    await waitFor(() => expect(db.links.find((l) => l.id === 'l1')?.cue).toBeNull());
  });

  it('reorders items and keeps the order after a reload', async () => {
    const db = renderAt('p1');
    const list = await itemList();
    expect(screen.getByRole('button', { name: 'Monter « Sport »' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Descendre « Sport »' }));
    await waitFor(() => expect(itemOrder(list)).toEqual(['Courses', 'Sport']));
    await waitFor(() =>
      expect(getApis().profilesApi.updateProfileItemPositions).toHaveBeenCalled(),
    );
    // What the server stored gives the same order.
    const stored = db.links
      .filter((l) => l.profile_id === 'p1')
      .sort((a, b) => a.position - b.position)
      .map((l) => l.item_id);
    expect(stored).toEqual(['i2', 'i1']);
  });

  it('removes an item from the profile, and "Annuler" puts it back', async () => {
    const db = renderAt('p1');
    await itemList();
    fireEvent.click(screen.getByRole('button', { name: 'Retirer « Courses » du profil' }));
    await waitFor(() => expect(screen.queryByText('Courses')).not.toBeInTheDocument());
    expect(db.items.some((i) => i.id === 'i2')).toBe(true); // the item itself stays
    fireEvent.click(await screen.findByRole('button', { name: 'Annuler' }));
    expect(await screen.findByText('Courses')).toBeInTheDocument();
    expect(db.links.find((l) => l.item_id === 'i2' && l.profile_id === 'p1')).toMatchObject({
      level: 'bonus',
      position: 20,
    });
  });

  it('adds an item from the library as bonus, at the end, without cue', async () => {
    const db = renderAt('p1');
    await itemList();
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
    const sheet = screen.getByRole('dialog', { name: 'Ajouter un item à ce profil' });
    const library = within(sheet).getByRole('list', { name: 'Bibliothèque' });
    expect(within(library).getAllByRole('listitem')).toHaveLength(1); // Lecture only
    fireEvent.click(within(sheet).getByRole('button', { name: 'Ajouter « Lecture »' }));

    await waitFor(() =>
      expect(db.links.find((l) => l.item_id === 'i3')).toMatchObject({
        profile_id: 'p1',
        level: 'bonus',
        position: 30,
        cue: null,
      }),
    );
    expect(
      await within(sheet).findByText('Tous tes items sont déjà dans ce profil.'),
    ).toBeInTheDocument();
  });

  it('creates a new item and adds it with its level and cue', async () => {
    const db = renderAt('p1');
    await itemList();
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
    const sheet = screen.getByRole('dialog');
    fireEvent.click(within(sheet).getByRole('radio', { name: 'Nouvel item' }));
    fireEvent.change(within(sheet).getByLabelText('Libellé'), { target: { value: 'Méditation' } });
    const levels = within(sheet).getByRole('group', { name: 'Niveau dans ce profil' });
    fireEvent.click(within(levels).getByRole('radio', { name: 'Minimum' }));
    fireEvent.change(within(sheet).getByLabelText('Repère dans ce profil (facultatif)'), {
      target: { value: 'au réveil' },
    });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Créer et ajouter' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const item = db.items.find((i) => i.label === 'Méditation');
    expect(db.links.find((l) => l.item_id === item?.id)).toMatchObject({
      profile_id: 'p1',
      level: 'minimum',
      cue: 'au réveil',
      position: 30,
    });
  });

  it('renames and recolors the profile', async () => {
    const db = renderAt('p1');
    await itemList();
    const save = screen.getByRole('button', { name: 'Enregistrer' });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Nom du profil'), {
      target: { value: 'Jour de travail' },
    });
    fireEvent.click(screen.getByRole('radio', { name: 'Bleu' }));
    fireEvent.click(save);
    await waitFor(() =>
      expect(db.profiles.find((p) => p.id === 'p1')).toMatchObject({
        name: 'Jour de travail',
        color: '#2C5A85',
      }),
    );
  });

  it('deletes a profile after a confirmation naming its days, then goes back to the list', async () => {
    const db = renderAt('p1');
    await itemList();
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Supprimer ce profil' })[0] as HTMLElement,
    );
    const dialog = screen.getByRole('alertdialog', { name: 'Supprimer « Semaine » ?' });
    expect(dialog).toHaveTextContent('Lundi et mardi passeront à « Aucun ».');
    expect(dialog).toHaveTextContent('les items restent dans ta bibliothèque');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }));

    expect(await screen.findByText('Liste des profils')).toBeInTheDocument();
    expect(db.profiles.map((p) => p.id)).toEqual(['p2']);
    expect(db.week).toEqual([]);
  });

  it('shows an empty state for an empty profile', async () => {
    renderAt('p1', { ...baseData(), links: [] });
    expect(await screen.findByText('Ce profil est vide')).toBeInTheDocument();
    expect(screen.getByText('Rien dans la journée minimum')).toBeInTheDocument();
  });

  it('explains when the profile no longer exists', async () => {
    renderAt('gone');
    expect(await screen.findByText('Ce profil n’existe plus')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Retour aux profils' }));
    expect(await screen.findByText('Liste des profils')).toBeInTheDocument();
  });
});
