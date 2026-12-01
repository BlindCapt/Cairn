import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router';
import { makeItem, makeLink, makeProfile } from '@/test/factories';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import { ProfilesPage } from './ProfilesPage';
import { createApis, serve } from './testServer';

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

function ProfileStub() {
  return <p>Édition de {useParams().profileId}</p>;
}

function renderPage() {
  const Wrapper = createWrapper(createTestQueryClient());
  function Providers({ children }: { children: ReactNode }) {
    return (
      <Wrapper>
        <MemoryRouter initialEntries={['/profiles']}>{children}</MemoryRouter>
      </Wrapper>
    );
  }
  render(
    <Routes>
      <Route path="/profiles" element={<ProfilesPage />} />
      <Route path="/profiles/:profileId" element={<ProfileStub />} />
    </Routes>,
    { wrapper: Providers },
  );
}

const semaine = makeProfile({ id: 'p1', name: 'Semaine', position: 10 });
const weekend = makeProfile({ id: 'p2', name: 'Week-end', color: '#2C5A85', position: 20 });
const sport = makeItem({ id: 'i1', label: 'Sport' });
const courses = makeItem({ id: 'i2', label: 'Courses' });
const old = makeItem({ id: 'i3', label: 'Ancien', archived_at: '2026-11-01T10:00:00Z' });

beforeEach(() => vi.clearAllMocks());

describe('ProfilesPage', () => {
  it('lists profiles with their minimum and bonus counts (archived items left out)', async () => {
    serve(getApis(), {
      items: [sport, courses, old],
      profiles: [semaine, weekend],
      links: [
        makeLink({ id: 'l1', profile_id: 'p1', item_id: 'i1', level: 'minimum' }),
        makeLink({ id: 'l2', profile_id: 'p1', item_id: 'i2', level: 'bonus', position: 20 }),
        makeLink({ id: 'l3', profile_id: 'p1', item_id: 'i3', level: 'minimum', position: 30 }),
        makeLink({ id: 'l4', profile_id: 'p2', item_id: 'i1', level: 'bonus' }),
      ],
    });
    renderPage();
    const list = await screen.findByRole('list', { name: 'Profils' });
    const links = within(list).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Semaine1 item minimum · 1 bonus',
      'Week-end1 bonus',
    ]);
  });

  it('shows an empty state, and offers "every day" when creating the first profile', async () => {
    const db = serve(getApis());
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Créer un profil' }));
    const sheet = screen.getByRole('dialog', { name: 'Nouveau profil' });
    expect(screen.getByLabelText('Nom du profil')).toHaveFocus();
    expect(
      within(sheet).getByRole('checkbox', { name: 'Utiliser ce profil tous les jours' }),
    ).toBeChecked();
    fireEvent.change(screen.getByLabelText('Nom du profil'), { target: { value: ' Semaine ' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Créer' }));

    expect(await screen.findByText(/Édition de profile-/)).toBeInTheDocument();
    expect(db.profiles.map((p) => p.name)).toEqual(['Semaine']);
    expect(getApis().profilesApi.setWeekdays).toHaveBeenCalledWith(
      [1, 2, 3, 4, 5, 6, 7],
      db.profiles[0]?.id,
    );
  });

  it('does not offer "every day" once a profile exists, and warns about a duplicate name', async () => {
    serve(getApis(), { profiles: [semaine] });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Nouveau' }));
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Nom du profil'), { target: { value: 'semaine' } });
    expect(screen.getByLabelText('Nom du profil')).toHaveAccessibleDescription(
      'Un profil porte déjà ce nom. Tu peux quand même créer celui-ci.',
    );
  });

  it('requires a name', async () => {
    serve(getApis(), { profiles: [semaine] });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Nouveau' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Créer' }));
    expect(screen.getByText('Donne un nom à ce profil.')).toBeInTheDocument();
    expect(getApis().profilesApi.createProfile).not.toHaveBeenCalled();
  });

  it('assigns a profile to a day, and "Aucun" to another', async () => {
    const db = serve(getApis(), {
      profiles: [semaine, weekend],
      week: [{ weekday: 7, profile_id: 'p2', user_id: 'user-1' }],
    });
    renderPage();
    const monday = await screen.findByRole('combobox', { name: 'Lundi' });
    expect(monday).toHaveDisplayValue('Aucun');
    expect(screen.getByRole('combobox', { name: 'Dimanche' })).toHaveDisplayValue('Week-end');

    fireEvent.change(monday, { target: { value: 'p1' } });
    await waitFor(() => expect(monday).toHaveDisplayValue('Semaine'));
    fireEvent.change(screen.getByRole('combobox', { name: 'Dimanche' }), { target: { value: '' } });
    await waitFor(() =>
      expect(db.week).toEqual([{ weekday: 1, profile_id: 'p1', user_id: 'user-1' }]),
    );
  });

  it('explains the week schedule needs a profile', async () => {
    serve(getApis());
    renderPage();
    expect(
      await screen.findByText('Crée un profil pour l’assigner aux jours de la semaine.'),
    ).toBeInTheDocument();
  });

  it('shows a calm error with a retry', async () => {
    serve(getApis());
    getApis().profilesApi.fetchProfiles.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Pas de connexion');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByRole('button', { name: 'Créer un profil' })).toBeInTheDocument();
  });
});
