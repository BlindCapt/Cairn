import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { createApis, serve, type ServerData } from '@/features/profiles/testServer';
import { TodayProvider } from '@/shared/hooks';
import { makeItem, makeLink, makeProfile } from '@/test/factories';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import type { ItemCheck } from './domain';
import { TodayPage } from './TodayPage';

// Profiles and items data layers: shared in-memory server. The factories run when the page
// imports the data layers, before any test.
const apis = vi.hoisted(() => ({ current: null as null | ReturnType<typeof createApis> }));
vi.mock('@/features/profiles/api', async () => {
  const { createApis: create } = await import('@/features/profiles/testServer');
  apis.current ??= create();
  return apis.current.profilesApi;
});
vi.mock('@/features/items/api', async () => {
  const { createApis: create } = await import('@/features/profiles/testServer');
  apis.current ??= create();
  return apis.current.itemsApi;
});

const blockDb = vi.hoisted(() => ({ sessions: [] as unknown[] }));
vi.mock('@/features/blocks/api', () => ({
  BlockConflictError: class extends Error {},
  fetchBlockSessions: vi.fn(async () => blockDb.sessions),
  fetchRunningSessions: vi.fn(async () => []),
  fetchNotedSessions: vi.fn(async () => []),
  insertSession: vi.fn(),
  updateSession: vi.fn(),
}));

vi.mock(
  '@/features/capture/api',
  async () => (await import('@/features/capture/testServer')).captureApi,
);

// Today's data layer: checks kept in memory.
const todayDb = vi.hoisted(() => ({ checks: [] as ItemCheck[] }));
vi.mock('./api', () => ({
  fetchOverrides: vi.fn(async () => []),
  fetchChecks: vi.fn(async (day: string) => todayDb.checks.filter((c) => c.day === day)),
  checkItem: vi.fn(async (itemId: string, day: string, note: unknown) => {
    todayDb.checks.push({
      id: `c-${itemId}`,
      user_id: 'u',
      item_id: itemId,
      day,
      note: note as ItemCheck['note'],
      checked_at: '2026-12-01T10:00:00Z',
    });
  }),
  uncheckItem: vi.fn(async (itemId: string, day: string) => {
    todayDb.checks = todayDb.checks.filter((c) => !(c.item_id === itemId && c.day === day));
  }),
  updateCheckNote: vi.fn(async (itemId: string, day: string, note: unknown) => {
    todayDb.checks = todayDb.checks.map((c) =>
      c.item_id === itemId && c.day === day ? { ...c, note: note as ItemCheck['note'] } : c,
    );
  }),
}));

function getApis() {
  if (!apis.current) throw new Error('apis not ready');
  return apis.current;
}

const semaine = makeProfile({ id: 'p1', name: 'Semaine' });
const link = (o: Parameters<typeof makeLink>[0]) => makeLink({ profile_id: 'p1', ...o });

function data(overrides: ServerData = {}): ServerData {
  return {
    items: [
      makeItem({ id: 'menage', label: 'Ménage' }),
      makeItem({ id: 'balade', label: 'Balade' }),
      makeItem({ id: 'courses', label: 'Courses' }),
      makeItem({ id: 'bilan', label: 'Bilan du soir', note_fields: ['Ce qui a marché'] }),
    ],
    profiles: [semaine],
    links: [
      link({
        id: 'l1',
        item_id: 'balade',
        level: 'minimum',
        position: 20,
        cue: 'après le déjeuner',
      }),
      link({ id: 'l2', item_id: 'menage', level: 'minimum', position: 10, cue: 'fin de matinée' }),
      link({ id: 'l3', item_id: 'courses', level: 'bonus', position: 30 }),
      link({ id: 'l4', item_id: 'bilan', level: 'bonus', position: 40 }),
    ],
    // 2026-12-01 is a Tuesday.
    week: [{ weekday: 2, profile_id: 'p1', user_id: 'user-1' }],
    ...overrides,
  };
}

function renderToday(serverData: ServerData = data()) {
  serve(getApis(), serverData);
  const Wrapper = createWrapper(createTestQueryClient());
  function Providers({ children }: { children: ReactNode }) {
    return (
      <Wrapper>
        <TodayProvider>
          <MemoryRouter>{children}</MemoryRouter>
        </TodayProvider>
      </Wrapper>
    );
  }
  render(<TodayPage />, { wrapper: Providers });
}

const gauge = () => screen.getByRole('progressbar', { name: 'Journée minimum' });

beforeEach(() => {
  vi.clearAllMocks();
  todayDb.checks = [];
  blockDb.sessions = [];
  // Only the clock is faked: promises and React Query timers run normally.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 1, 10, 0));
});
afterEach(() => vi.useRealTimers());

describe('TodayPage', () => {
  it('shows the date, the profile of the day, and its tasks in order with their cues', async () => {
    renderToday();
    const minimum = await screen.findByRole('list', { name: 'Tâches minimum' });
    expect(screen.getByText('Mardi 1 décembre')).toBeInTheDocument();
    expect(screen.getByText('Profil du jour :').parentElement).toHaveTextContent('Semaine');
    const names = within(minimum)
      .getAllByRole('checkbox')
      .map((box) => box.closest('label')?.textContent);
    expect(names).toEqual(['Ménagefin de matinée', 'Baladeaprès le déjeuner']);
    const bonus = screen.getByRole('list', { name: 'Tâches bonus' });
    expect(within(bonus).getByRole('checkbox', { name: 'Courses' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'En plus, si ça vient' })).toBeInTheDocument();
  });

  it('moves the gauge at once when checking, and back when unchecking', async () => {
    renderToday();
    const box = await screen.findByRole('checkbox', { name: 'Ménage' });
    expect(gauge()).toHaveAttribute('aria-valuenow', '0');
    expect(gauge()).toHaveAttribute('aria-valuemax', '2');
    fireEvent.click(box);
    await waitFor(() => expect(gauge()).toHaveAttribute('aria-valuenow', '1'));
    expect(box).toBeChecked();
    fireEvent.click(box);
    await waitFor(() => expect(gauge()).toHaveAttribute('aria-valuenow', '0'));
  });

  it('shows the success message when every minimum task is checked, and hides it when one is unchecked', async () => {
    renderToday();
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Ménage' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Balade' }));
    expect(
      await screen.findByText('Journée minimum réussie. Le reste est en bonus.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Balade' }));
    await waitFor(() =>
      expect(screen.queryByText(/Journée minimum réussie/)).not.toBeInTheDocument(),
    );
  });

  it('does not count bonus tasks in the gauge', async () => {
    renderToday();
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Courses' }));
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Courses' })).toBeChecked());
    expect(gauge()).toHaveAttribute('aria-valuenow', '0');
  });

  it('checks a task with a note and shows the note under it', async () => {
    renderToday();
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Bilan du soir' }));
    const sheet = screen.getByRole('dialog', { name: 'Bilan du soir' });
    fireEvent.change(within(sheet).getByLabelText('Ce qui a marché'), {
      target: { value: 'Sport' },
    });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Valider' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('Sport')).toBeInTheDocument();
    expect(todayDb.checks[0]?.note).toEqual([{ label: 'Ce qui a marché', value: 'Sport' }]);
  });

  it('counts minimum blocks in the gauge ("blocs inclus")', async () => {
    const base = data();
    renderToday({
      ...base,
      items: [...(base.items ?? []), makeItem({ id: 'bloc', label: 'Bloc projet', type: 'block' })],
      links: [
        ...(base.links ?? []),
        link({ id: 'l5', item_id: 'bloc', level: 'minimum', position: 5 }),
      ],
    });
    await screen.findByRole('list', { name: 'Tâches minimum' });
    expect(gauge()).toHaveAttribute('aria-valuemax', '3');
    expect(screen.getByText('· blocs inclus')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Bloc projet' })).not.toBeInTheDocument();
  });

  it('shows the block carousel and counts a minimum block done today', async () => {
    const base = data();
    blockDb.sessions = [
      {
        id: 's1',
        user_id: 'u',
        item_id: 'bloc',
        day: '2026-12-01',
        status: 'done',
        elapsed_seconds: 3600,
        resumed_at: null,
        note: null,
        started_at: null,
        ended_at: '2026-12-01T09:00:00Z',
        updated_at: '',
      },
    ];
    renderToday({
      ...base,
      items: [...(base.items ?? []), makeItem({ id: 'bloc', label: 'Bloc projet', type: 'block' })],
      links: [
        ...(base.links ?? []),
        link({ id: 'l5', item_id: 'bloc', level: 'minimum', position: 5 }),
      ],
    });
    expect(await screen.findByRole('article', { name: 'Bloc projet' })).toHaveTextContent('Fait');
    expect(gauge()).toHaveAttribute('aria-valuenow', '1');
    expect(gauge()).toHaveAttribute('aria-valuemax', '3');
  });

  it('shows "Juste aujourd’hui" even on a day without profile', async () => {
    const { serveCaptures, makeCapture } = await import('@/features/capture/testServer');
    serveCaptures([
      makeCapture({ text: 'Déposer le colis', status: 'planned', planned_date: '2026-12-01' }),
    ]);
    renderToday(data({ week: [{ weekday: 1, profile_id: 'p1', user_id: 'user-1' }] }));
    expect(await screen.findByRole('checkbox', { name: 'Déposer le colis' })).toBeInTheDocument();
    serveCaptures([]);
  });

  it('explains a day without profile, with a link to the week schedule', async () => {
    renderToday(data({ week: [{ weekday: 1, profile_id: 'p1', user_id: 'user-1' }] }));
    expect(await screen.findByText('Pas de profil prévu aujourd’hui')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Régler la semaine type' })).toHaveAttribute(
      'href',
      '/profiles',
    );
  });

  it('explains an empty profile, with a link to compose it', async () => {
    renderToday(data({ links: [] }));
    expect(await screen.findByText('« Semaine » ne contient aucun item')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Composer ce profil' })).toHaveAttribute(
      'href',
      '/profiles/p1',
    );
  });

  it('moves to the new day at midnight: the boxes of the new day are empty', async () => {
    renderToday(
      data({
        week: [
          { weekday: 2, profile_id: 'p1', user_id: 'user-1' },
          { weekday: 3, profile_id: 'p1', user_id: 'user-1' },
        ],
      }),
    );
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Ménage' }));
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Ménage' })).toBeChecked());

    vi.setSystemTime(new Date(2026, 11, 2, 0, 1));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(screen.getByText('Mercredi 2 décembre')).toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Ménage' })).not.toBeChecked());
    expect(todayDb.checks).toHaveLength(1); // yesterday's check stays in the history
  });

  it('shows a calm error with a retry', async () => {
    serve(getApis(), data());
    getApis().profilesApi.fetchWeekSchedule.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const Wrapper = createWrapper(createTestQueryClient());
    render(
      <Wrapper>
        <TodayProvider>
          <MemoryRouter>
            <TodayPage />
          </MemoryRouter>
        </TodayProvider>
      </Wrapper>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Pas de connexion');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByRole('list', { name: 'Tâches minimum' })).toBeInTheDocument();
  });
});
