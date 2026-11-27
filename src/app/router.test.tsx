import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { AuthProvider } from '@/features/auth';
import { toLocalISODate } from '@/shared/lib/dates';
import { createSupabaseMock, fakeSession } from '@/test/mockSupabase';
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
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
  return router;
}

beforeEach(() => {
  vi.clearAllMocks();
  mock().setSession(null);
});

describe('router, signed in', () => {
  beforeEach(() => mock().setSession(fakeSession));

  it.each([
    ['/', 'Aujourd’hui'],
    ['/week', 'Semaine'],
    ['/capture', 'Capture'],
    ['/profiles', 'Profils'],
    ['/items', 'Items'],
  ])('renders %s', async (path, title) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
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
    expect(mock().client.rpc).toHaveBeenCalledTimes(1);
    expect(mock().client.rpc).toHaveBeenCalledWith('return_overdue_captures', {
      today: toLocalISODate(),
    });
  });

  it('signs out and goes back to /login', async () => {
    const router = renderAt('/capture');
    fireEvent.click(await screen.findByRole('button', { name: 'Se déconnecter' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Connexion' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(mock().client.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('router, signed out', () => {
  it.each(['/', '/week', '/capture', '/profiles', '/items', '/unknown'])(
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
    expect(screen.getByRole('status')).toHaveTextContent('Chargement…');
    expect(screen.queryByRole('heading', { name: 'Connexion' })).not.toBeInTheDocument();
  });
});
