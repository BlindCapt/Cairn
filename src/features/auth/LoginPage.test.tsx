import { fireEvent, render, screen } from '@testing-library/react';
import type { createSupabaseMock } from '@/test/mockSupabase';
import { AuthContext, type AuthContextValue } from './AuthContext';
import { LoginPage } from './LoginPage';

const supabaseMock = vi.hoisted(() => ({
  current: null as ReturnType<typeof createSupabaseMock> | null,
}));
vi.mock('@/shared/lib/supabase', async () => {
  const { createSupabaseMock: create } = await import('@/test/mockSupabase');
  supabaseMock.current = create();
  return { supabase: supabaseMock.current.client };
});

function client() {
  if (!supabaseMock.current) throw new Error('Supabase mock not initialised');
  return supabaseMock.current.client;
}

function renderLogin(overrides: Partial<AuthContextValue> = {}) {
  const value: AuthContextValue = {
    session: null,
    user: null,
    loading: false,
    linkError: null,
    startupError: null,
    retry: vi.fn(),
    signOut: vi.fn(),
    ...overrides,
  };
  render(
    <AuthContext.Provider value={value}>
      <LoginPage />
    </AuthContext.Provider>,
  );
}

function submit(email: string) {
  fireEvent.change(screen.getByLabelText('Adresse email'), { target: { value: email } });
  fireEvent.click(screen.getByRole('button', { name: 'Recevoir un lien de connexion' }));
}

beforeEach(() => vi.clearAllMocks());

describe('LoginPage', () => {
  it('sends a magic link back to the app origin, then confirms', async () => {
    renderLogin();
    submit('  me@example.com ');

    expect(screen.getByRole('button', { name: 'Envoi en cours…' })).toBeDisabled();
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Lien envoyé à me@example.com, vérifie ta boîte mail.',
    );
    expect(client().auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'me@example.com',
      options: { emailRedirectTo: window.location.origin },
    });
  });

  it('lets the user change the address after sending', async () => {
    renderLogin();
    submit('me@example.com');
    fireEvent.click(await screen.findByRole('button', { name: 'Changer d’adresse' }));
    expect(screen.getByLabelText('Adresse email')).toHaveValue('me@example.com');
  });

  it('shows a readable message when sending is rate limited', async () => {
    client().auth.signInWithOtp.mockResolvedValueOnce({
      data: {},
      error: {
        code: 'over_email_send_rate_limit',
        status: 429,
        message: 'email rate limit exceeded',
      },
    });
    renderLogin();
    submit('me@example.com');
    expect(await screen.findByRole('alert')).toHaveTextContent(/limité/);
    expect(screen.getByLabelText('Adresse email')).toBeEnabled();
  });

  it('shows the error carried back by a failed magic link', () => {
    renderLogin({ linkError: 'Ce lien a expiré ou a déjà été utilisé. Demande un nouveau lien.' });
    expect(screen.getByRole('alert')).toHaveTextContent(/expiré/);
  });
});
