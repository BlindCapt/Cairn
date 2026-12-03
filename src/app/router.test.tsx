import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { toLocalISODate } from '@/shared/lib/dates';
import { createSupabaseMock, fakeSession } from '@/test/mockSupabase';
import { AppProviders } from './AppProviders';
import { routes } from './router';

const supabaseMock = vi.hoisted(() => ({
  current: null as ReturnType<typeof createSupabaseMock> | null,
}));
vi.mock('@/shared/lib/supabase', async () => {
  const { createSupabaseMock: create } = await import('@/test/mockSupabase');
  supabaseMock.current = create();
  return { supabase: supabaseMock.current.client };
});

function mock() {
  if (!supabaseMock.current) throw new Error('Supabase mock not initialised');
  return supabaseMock.current;
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

beforeEach(() => {
  vi.clearAllMocks();
  mock().setSession(null);
  mock().setSessionError(null);
});

const offlineError = { name: 'AuthRetryableFetchError', message: 'Failed to fetch', status: 0 };

describe('router, signed in', () => {
  beforeEach(() => mock().setSession(fakeSession));

  it.each([
    ['/', 'Aujourd’hui'],
    ['/capture', 'Capture'],
    ['/profiles', 'Profils'],
    ['/items', 'Items'],
    ['/settings', 'Réglages'],
  ])('renders %s with its title', async (path, title) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe(`${title} · Cairn`));
  });

  it.each(['/', '/capture', '/profiles', '/items'])(
    'shows a clean empty state on %s',
    async (path) => {
      renderAt(path);
      await screen.findByRole('heading', { level: 1 });
      expect(screen.getByRole('main')).not.toBeEmptyDOMElement();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    },
  );

  it('shows 4 tabs, without Week until v0.2', async () => {
    renderAt('/');
    const nav = await screen.findByRole('navigation', { name: 'Navigation principale' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Aujourd’hui',
      'Capture',
      'Profils',
      'Items',
    ]);
    expect(within(nav).getByRole('link', { name: 'Aujourd’hui' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('navigates between tabs', async () => {
    const router = renderAt('/');
    const nav = await screen.findByRole('navigation', { name: 'Navigation principale' });
    fireEvent.click(within(nav).getByRole('link', { name: 'Items' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Items' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/items');
  });

  it('shows the quick capture button on Today, Profiles and Items, not on Capture', async () => {
    const router = renderAt('/');
    fireEvent.click(await screen.findByRole('button', { name: 'Capture rapide' }));
    expect(screen.getByRole('dialog', { name: 'Capture rapide' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    await act(() => router.navigate('/capture'));
    await screen.findByRole('heading', { level: 1, name: 'Capture' });
    expect(screen.queryByRole('button', { name: 'Capture rapide' })).not.toBeInTheDocument();
  });

  it('redirects the hidden Week screen to Today', async () => {
    const router = renderAt('/week');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aujourd’hui' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('opens Settings from the header, and comes back', async () => {
    const router = renderAt('/capture');
    fireEvent.click(await screen.findByRole('link', { name: 'Réglages' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Réglages' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retour' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Capture' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/capture');
  });

  it('goes to Today when "Retour" is used on a directly opened Settings screen', async () => {
    const router = renderAt('/settings');
    fireEvent.click(await screen.findByRole('button', { name: 'Retour' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aujourd’hui' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('opens the component check page from Settings, with a working sheet and toast', async () => {
    renderAt('/settings');
    fireEvent.click(
      await screen.findByRole('link', { name: 'Vérifier l’affichage des composants' }),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Composants' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir une feuille' }));
    expect(screen.getByRole('dialog', { name: 'Feuille d’exemple' })).toBeInTheDocument();
    expect(screen.getByLabelText('Premier champ')).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Afficher un toast' }));
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.getByText('Annulé : rien n’a changé')).toBeInTheDocument();
  });

  it('shows the account email and the app version in Settings', async () => {
    renderAt('/settings');
    expect(await screen.findByText('test@example.com')).toBeInTheDocument();
    expect(screen.getByText('Version de l’app')).toBeInTheDocument();
  });

  it('redirects /login to Today', async () => {
    const router = renderAt('/login');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aujourd’hui' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('returns overdue captures once, with the local date', async () => {
    renderAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Aujourd’hui' });
    await waitFor(() => expect(mock().client.rpc).toHaveBeenCalledTimes(1));
    expect(mock().client.rpc).toHaveBeenCalledWith('return_overdue_captures', {
      today: toLocalISODate(),
    });
  });

  it('forgets cached data when signing out', async () => {
    mock().setSession(fakeSession);
    mock().setTableResult('items', {
      data: [
        {
          id: 'i1',
          label: 'Secret',
          type: 'task',
          note_fields: [],
          archived_at: null,
          duration_min: null,
        },
      ],
      error: null,
    });
    const router = renderAt('/items');
    expect(await screen.findByText('Secret')).toBeInTheDocument();
    // Another account signs in on the same device: its library is empty.
    mock().setTableResult('items', { data: [], error: null });
    act(() => mock().emit('SIGNED_OUT', null));
    await screen.findByRole('heading', { level: 1, name: 'Connexion' });
    act(() => mock().emit('SIGNED_IN', fakeSession));
    await screen.findByRole('heading', { level: 1, name: 'Aujourd’hui' });
    await act(() => router.navigate('/items'));
    expect(await screen.findByText('Aucun item')).toBeInTheDocument();
    expect(screen.queryByText('Secret')).not.toBeInTheDocument();
  });

  it('signs out from Settings and goes back to /login', async () => {
    const router = renderAt('/settings');
    fireEvent.click(await screen.findByRole('button', { name: 'Se déconnecter' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Connexion' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(mock().client.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('edge cases', () => {
  afterEach(() => vi.restoreAllMocks());

  it('goes back to /login cleanly when the session expires during use', async () => {
    mock().setSession(fakeSession);
    const router = renderAt('/items');
    await screen.findByRole('heading', { level: 1, name: 'Items' });
    act(() => mock().emit('SIGNED_OUT', null));
    expect(await screen.findByRole('heading', { level: 1, name: 'Connexion' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('shows a calm screen with "Réessayer" when offline at startup, not the login page', async () => {
    mock().setSession(fakeSession);
    mock().setSessionError(offlineError);
    const router = renderAt('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Pas de connexion pour l’instant');
    expect(screen.queryByRole('heading', { name: 'Connexion' })).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');

    // Network back: "Réessayer" restores the session.
    mock().setSessionError(null);
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aujourd’hui' }),
    ).toBeInTheDocument();
  });

  it('retries on its own when the network comes back', async () => {
    mock().setSession(fakeSession);
    mock().setSessionError(offlineError);
    renderAt('/');
    await screen.findByRole('alert');
    mock().setSessionError(null);
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aujourd’hui' }),
    ).toBeInTheDocument();
  });

  it('shows a calm offline notice when the network drops, without crashing', async () => {
    mock().setSession(fakeSession);
    renderAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Aujourd’hui' });
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(await screen.findByText(/Hors connexion/)).toBeInTheDocument();
    onLine.mockReturnValue(true);
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => expect(screen.queryByText(/Hors connexion/)).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { level: 1, name: 'Aujourd’hui' })).toBeInTheDocument();
  });
});

describe('router, signed out', () => {
  it.each(['/', '/week', '/capture', '/profiles', '/items', '/settings', '/unknown'])(
    'redirects %s to /login',
    async (path) => {
      const router = renderAt(path);
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Connexion' }),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/login');
      expect(mock().client.rpc).not.toHaveBeenCalled();
    },
  );

  it('shows a neutral screen while the session loads', () => {
    renderAt('/');
    expect(screen.getByText('Chargement…')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Connexion' })).not.toBeInTheDocument();
  });
});
