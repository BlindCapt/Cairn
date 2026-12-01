import { useQuery } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react';
import { createSupabaseMock } from '@/test/mockSupabase';
import { AppProviders } from './AppProviders';

const supabaseMock = vi.hoisted(() => ({
  current: null as ReturnType<typeof createSupabaseMock> | null,
}));
vi.mock('@/shared/lib/supabase', async () => {
  const { createSupabaseMock: create } = await import('@/test/mockSupabase');
  supabaseMock.current = create();
  return { supabase: supabaseMock.current.client };
});

function FailingQuery({ error }: { error: unknown }) {
  useQuery({ queryKey: ['test'], queryFn: () => Promise.reject(error), retry: false });
  return null;
}

describe('AppProviders', () => {
  beforeEach(() => vi.clearAllMocks());

  it('signs out on this device when a request fails because the session expired', async () => {
    render(
      <AppProviders>
        <FailingQuery error={Object.assign(new Error('JWT expired'), { code: 'PGRST301' })} />
      </AppProviders>,
    );
    await waitFor(() =>
      expect(supabaseMock.current?.client.auth.signOut).toHaveBeenCalledWith({ scope: 'local' }),
    );
  });

  it('keeps the session on other errors', async () => {
    render(
      <AppProviders>
        <FailingQuery error={new TypeError('Failed to fetch')} />
      </AppProviders>,
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(supabaseMock.current?.client.auth.signOut).not.toHaveBeenCalled();
  });
});
