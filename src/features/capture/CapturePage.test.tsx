import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { TodayProvider } from '@/shared/hooks';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import { CapturePage } from './CapturePage';
import { captureDb, makeCapture, serveCaptures } from './testServer';

vi.mock('./api', async () => (await import('./testServer')).captureApi);

function Location() {
  return <p data-testid="location">{useLocation().search}</p>;
}

function renderPage(path = '/capture') {
  const Wrapper = createWrapper(createTestQueryClient());
  function Providers({ children }: { children: ReactNode }) {
    return (
      <Wrapper>
        <TodayProvider>
          <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
        </TodayProvider>
      </Wrapper>
    );
  }
  render(
    <Routes>
      <Route
        path="/capture"
        element={
          <>
            <CapturePage />
            <Location />
          </>
        }
      />
    </Routes>,
    { wrapper: Providers },
  );
}

const inboxList = () => screen.findByRole('list', { name: 'À trier' });
const rowOf = (text: string) => screen.getByText(text).closest('li') as HTMLElement;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 1, 10, 0));
});
afterEach(() => vi.useRealTimers());

describe('CapturePage', () => {
  it('lists returned tasks first, then new ones (most recent first)', async () => {
    serveCaptures([
      makeCapture({ id: 'a', text: 'Ancienne', created_at: '2026-12-01T07:00:00Z' }),
      makeCapture({
        id: 'r',
        text: 'Revenue',
        returned: true,
        original_date: '2026-11-30',
        created_at: '2026-11-29T10:00:00Z',
      }),
      makeCapture({ id: 'b', text: 'Récente', created_at: '2026-12-01T09:00:00Z' }),
    ]);
    renderPage();
    const list = await inboxList();
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.querySelector('p')?.textContent),
    ).toEqual(['Revenue', 'Récente', 'Ancienne']);
    expect(screen.getByRole('heading', { name: 'À trier · 3' })).toBeInTheDocument();
  });

  it('adds a capture from the field', async () => {
    serveCaptures([]);
    renderPage();
    expect(await screen.findByText('Rien à trier')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Noter un truc'), {
      target: { value: 'Rappeler le garage' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
    expect(await within(await inboxList()).findByText('Rappeler le garage')).toBeInTheDocument();
    expect(screen.getByLabelText('Noter un truc')).toHaveValue('');
  });

  it('sends a capture to today', async () => {
    serveCaptures([makeCapture()]);
    renderPage();
    await inboxList();
    fireEvent.click(within(rowOf('Croquettes')).getByRole('button', { name: 'Aujourd’hui' }));
    await waitFor(() =>
      expect(captureDb.rows[0]).toMatchObject({ status: 'planned', planned_date: '2026-12-01' }),
    );
    expect(await screen.findByText('Rien à trier')).toBeInTheDocument();
  });

  it('plans a capture for tomorrow: it shows in "Prévues"', async () => {
    serveCaptures([makeCapture()]);
    renderPage();
    await inboxList();
    fireEvent.click(within(rowOf('Croquettes')).getByRole('button', { name: 'Choisir une date' }));
    const sheet = screen.getByRole('dialog', { name: 'Choisir une date' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Demain' }));
    await waitFor(() =>
      expect(captureDb.rows[0]).toMatchObject({ status: 'planned', planned_date: '2026-12-02' }),
    );
    const planned = await screen.findByText('Prévues (1)');
    fireEvent.click(planned);
    expect(screen.getByRole('heading', { name: 'Mercredi 2 décembre' })).toBeInTheDocument();
  });

  it('refuses a past date in the date picker', async () => {
    serveCaptures([makeCapture()]);
    renderPage();
    await inboxList();
    fireEvent.click(within(rowOf('Croquettes')).getByRole('button', { name: 'Choisir une date' }));
    const sheet = screen.getByRole('dialog');
    const input = within(sheet).getByLabelText('Autre date');
    expect(input).toHaveAttribute('min', '2026-12-01');
    fireEvent.change(input, { target: { value: '2026-11-20' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Valider' }));
    expect(within(sheet).getByText('Choisis une date à partir d’aujourd’hui.')).toBeInTheDocument();
    expect(captureDb.rows[0]?.status).toBe('inbox');
  });

  it('Traité then Annuler: the line comes back at its place', async () => {
    serveCaptures([
      makeCapture({ id: 'a', text: 'Première', created_at: '2026-12-01T09:00:00Z' }),
      makeCapture({ id: 'b', text: 'Seconde', created_at: '2026-12-01T08:00:00Z' }),
    ]);
    renderPage();
    await inboxList();
    fireEvent.click(within(rowOf('Première')).getByRole('button', { name: 'Traité' }));
    await waitFor(() => expect(screen.queryByText('Première')).not.toBeInTheDocument());
    fireEvent.click(await screen.findByRole('button', { name: 'Annuler' }));
    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'À trier' }))
          .getAllByRole('listitem')
          .map((li) => li.querySelector('p')?.textContent),
      ).toEqual(['Première', 'Seconde']),
    );
    expect(captureDb.rows.find((r) => r.id === 'a')?.status).toBe('inbox');
  });

  it('edits and deletes a capture from "…"', async () => {
    serveCaptures([makeCapture()]);
    renderPage();
    await inboxList();
    fireEvent.click(screen.getByRole('button', { name: 'Plus d’actions pour « Croquettes »' }));
    fireEvent.click(screen.getByRole('button', { name: 'Modifier' }));
    fireEvent.change(screen.getByLabelText('Texte'), { target: { value: 'Croquettes chiot' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(screen.getByText('Croquettes chiot')).toBeInTheDocument());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.click(
      screen.getByRole('button', { name: 'Plus d’actions pour « Croquettes chiot »' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Supprimer cette capture ?' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(captureDb.rows).toEqual([]));
  });

  it('sends a planned task back to the Capture, without date', async () => {
    serveCaptures([makeCapture({ status: 'planned', planned_date: '2026-12-04' })]);
    renderPage();
    fireEvent.click(await screen.findByText('Prévues (1)'));
    fireEvent.click(screen.getByRole('button', { name: 'Remettre dans la Capture' }));
    await waitFor(() =>
      expect(captureDb.rows[0]).toMatchObject({ status: 'inbox', planned_date: null }),
    );
    expect(await within(await inboxList()).findByText('Croquettes')).toBeInTheDocument();
  });

  it('opens the quick capture directly with ?quick=1 (PWA shortcut), then cleans the URL', async () => {
    serveCaptures([]);
    renderPage('/capture?quick=1');
    expect(screen.getByRole('dialog', { name: 'Capture rapide' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(''));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows a calm error with a retry', async () => {
    serveCaptures([makeCapture()]);
    const { captureApi } = await import('./testServer');
    captureApi.fetchCaptures.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Pas de connexion');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await inboxList()).toBeInTheDocument();
  });
});
