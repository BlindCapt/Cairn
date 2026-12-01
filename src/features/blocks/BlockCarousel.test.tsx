import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { makeItem } from '@/test/factories';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import { BlockCarousel, type CarouselBlock } from './BlockCarousel';
import type { BlockSession, SessionPatch } from './domain';
import { StaleBlockBanner } from './StaleBlockBanner';

// In-memory block sessions, with the same conditional-write rules as the real data layer.
const server = vi.hoisted(() => ({
  sessions: [] as BlockSession[],
  log: [] as string[],
  failNext: null as unknown,
}));
vi.mock('./api', async () => {
  class BlockConflictError extends Error {
    readonly reason: string;
    constructor(reason: string) {
      super('Ce bloc a changé sur un autre appareil. L’écran a été mis à jour.');
      this.name = 'BlockConflictError';
      this.reason = reason;
    }
  }
  const take = () => {
    const error = server.failNext;
    server.failNext = null;
    if (error) throw error;
  };
  return {
    BlockConflictError,
    fetchBlockSessions: async (day: string) => server.sessions.filter((s) => s.day === day),
    fetchRunningSessions: async () => server.sessions.filter((s) => s.status === 'running'),
    fetchNotedSessions: async () => server.sessions.filter((s) => s.status === 'done' && s.note),
    insertSession: async (itemId: string, day: string, patch: SessionPatch) => {
      take();
      server.log.push(`insert:${itemId}`);
      const row = {
        id: `s-${itemId}-${day}`,
        user_id: 'u',
        item_id: itemId,
        day,
        elapsed_seconds: 0,
        note: null,
        resumed_at: null,
        started_at: null,
        ended_at: null,
        updated_at: '',
        status: 'todo',
        ...patch,
      } as BlockSession;
      server.sessions.push(row);
      return row;
    },
    updateSession: async (session: BlockSession, patch: SessionPatch) => {
      take();
      const row = server.sessions.find((s) => s.id === session.id);
      if (!row || row.status !== session.status) throw new BlockConflictError('changed');
      server.log.push(`update:${session.item_id}:${patch.status}`);
      Object.assign(row, patch);
      return row;
    },
  };
});

const day = '2026-12-01';
const bloc = makeItem({
  id: 'bloc',
  label: 'Bloc projet',
  type: 'block',
  note_fields: ['Où j’en suis'],
});
const veille = makeItem({ id: 'veille', label: 'Veille', type: 'block' });
const lecture = makeItem({ id: 'lecture', label: 'Lecture', type: 'block' });
const itemsById = new Map([bloc, veille, lecture].map((item) => [item.id, item]));

function row(overrides: Partial<BlockSession>): BlockSession {
  return {
    id: 'x',
    user_id: 'u',
    item_id: 'bloc',
    day,
    status: 'running',
    elapsed_seconds: 0,
    resumed_at: new Date(2026, 11, 1, 9, 0).toISOString(),
    note: null,
    started_at: null,
    ended_at: null,
    updated_at: '',
    ...overrides,
  };
}

/** Renders the carousel from the server's current sessions, like Today does. */
function Harness({ items }: { items: (typeof bloc)[] }) {
  return <Live items={items} />;
}

import { useBlockSessions } from './hooks';
function Live({ items }: { items: (typeof bloc)[] }) {
  const sessions = useBlockSessions(day);
  if (!sessions.data) return null;
  const blocks: CarouselBlock[] = items.map((item, index) => ({
    item,
    level: index === 0 ? 'minimum' : 'bonus',
    session: sessions.data.find((s) => s.item_id === item.id) ?? null,
  }));
  return <BlockCarousel blocks={blocks} today={day} itemsById={itemsById} />;
}

function renderWith(children: ReactNode) {
  render(children, { wrapper: createWrapper(createTestQueryClient()) });
}

/** Waits until the blocks and the running state are loaded (actions enabled). */
async function ready() {
  await screen.findAllByRole('article');
  await waitFor(() =>
    expect(
      screen
        .getAllByRole('button')
        .filter((b) =>
          ['Démarrer', 'Pause', 'Reprendre', 'Terminer', 'Rouvrir'].includes(b.textContent ?? ''),
        )
        .every((b) => !(b as HTMLButtonElement).disabled),
    ).toBe(true),
  );
}

const cardOf = (label: string) => screen.getByRole('article', { name: label });
const cardOrder = () =>
  screen.getAllByRole('article').map((a) => a.querySelector('h3')?.textContent);

beforeEach(() => {
  server.sessions = [];
  server.log = [];
  server.failNext = null;
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 1, 10, 0));
});
afterEach(() => vi.useRealTimers());

describe('BlockCarousel', () => {
  it('lists blocks not done first, in profile order, then done ones', async () => {
    server.sessions = [row({ id: 's1', item_id: 'bloc', status: 'done', resumed_at: null })];
    renderWith(<Harness items={[bloc, veille, lecture]} />);
    await ready();
    expect(cardOrder()).toEqual(['Veille', 'Lecture', 'Bloc projet']);
    expect(screen.getByRole('button', { name: /Aller au bloc 1 sur 3/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('starts a block: the chrono runs at once', async () => {
    renderWith(<Harness items={[bloc]} />);
    await ready();
    const start = screen.getByRole('button', { name: 'Démarrer' });
    fireEvent.click(start);
    await waitFor(() =>
      expect(within(cardOf('Bloc projet')).getByRole('timer')).toHaveTextContent('0:00'),
    );
    expect(cardOf('Bloc projet')).toHaveTextContent('En cours');
    await waitFor(() => expect(server.log).toEqual(['insert:bloc']));
  });

  it('asks before starting a 2nd block, then pauses the 1st and starts the 2nd, in that order', async () => {
    server.sessions = [row({ id: 's1', item_id: 'bloc' })];
    renderWith(<Harness items={[bloc, veille]} />);
    await ready();
    const start = within(cardOf('Veille')).getByRole('button', { name: 'Démarrer' });
    fireEvent.click(start);
    const dialog = await screen.findByRole('alertdialog', { name: '« Bloc projet » est en cours' });
    expect(dialog).toHaveTextContent('Il sera mis en pause, puis « Veille » démarrera.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Démarrer « Veille »' }));

    await waitFor(() => expect(server.log).toEqual(['update:bloc:paused', 'insert:veille']));
    await waitFor(() => expect(cardOf('Bloc projet')).toHaveTextContent('En pause'));
    expect(cardOf('Veille')).toHaveTextContent('En cours');
  });

  it('cancelling the switch changes nothing', async () => {
    server.sessions = [row({ id: 's1', item_id: 'bloc' })];
    renderWith(<Harness items={[bloc, veille]} />);
    await ready();
    const start = within(cardOf('Veille')).getByRole('button', { name: 'Démarrer' });
    fireEvent.click(start);
    fireEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Annuler' }),
    );
    expect(server.log).toEqual([]);
  });

  it('pauses and resumes, keeping the cumulated time', async () => {
    server.sessions = [row({ id: 's1', item_id: 'bloc' })]; // running since 9:00, it is 10:00
    renderWith(<Harness items={[bloc]} />);
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    await waitFor(() => expect(cardOf('Bloc projet')).toHaveTextContent('En pause'));
    expect(within(cardOf('Bloc projet')).getByRole('timer')).toHaveTextContent('1:00:00');
    vi.setSystemTime(new Date(2026, 11, 1, 11, 0)); // an hour of pause does not count
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre' }));
    await waitFor(() => expect(cardOf('Bloc projet')).toHaveTextContent('En cours'));
    expect(within(cardOf('Bloc projet')).getByRole('timer')).toHaveTextContent('1:00:00');
  });

  it('finishes a block with a corrected time and a note: done, at the end of the carousel', async () => {
    server.sessions = [row({ id: 's1', item_id: 'bloc' })];
    renderWith(<Harness items={[bloc, veille]} />);
    await ready();
    fireEvent.click(within(cardOf('Bloc projet')).getByRole('button', { name: 'Terminer' }));
    const sheet = screen.getByRole('dialog', { name: 'Terminer « Bloc projet »' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Retirer 5 minutes' }));
    fireEvent.change(within(sheet).getByLabelText('Où j’en suis'), {
      target: { value: 'Tester le paiement' },
    });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Valider' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(server.sessions[0]).toMatchObject({
      status: 'done',
      elapsed_seconds: 3300,
      note: [{ label: 'Où j’en suis', value: 'Tester le paiement' }],
    });
    await waitFor(() => expect(cardOrder()).toEqual(['Veille', 'Bloc projet']));
    expect(cardOf('Bloc projet')).toHaveTextContent('Dernière note · Aujourd’hui');
  });

  it('reopens a block done today as paused', async () => {
    server.sessions = [
      row({ id: 's1', item_id: 'bloc', status: 'done', resumed_at: null, elapsed_seconds: 600 }),
    ];
    renderWith(<Harness items={[bloc]} />);
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Rouvrir' }));
    await waitFor(() => expect(cardOf('Bloc projet')).toHaveTextContent('En pause'));
  });

  it('shows yesterday’s note with "Hier"', async () => {
    server.sessions = [
      row({
        id: 'old',
        item_id: 'bloc',
        day: '2026-11-30',
        status: 'done',
        resumed_at: null,
        note: [{ label: 'Où j’en suis', value: 'Reprendre le panier' }],
        ended_at: '2026-11-30T18:00:00Z',
      }),
    ];
    renderWith(<Harness items={[bloc]} />);
    expect(await screen.findByText('Dernière note · Hier')).toBeInTheDocument();
    expect(screen.getByText('Reprendre le panier')).toBeInTheDocument();
  });

  it('explains a conflict with another device and reloads the real state', async () => {
    server.sessions = [row({ id: 's1', item_id: 'bloc' })];
    renderWith(<Harness items={[bloc]} />);
    await ready();
    // Meanwhile, the block was paused on the phone.
    server.sessions[0] = {
      ...server.sessions[0],
      status: 'paused',
      resumed_at: null,
      elapsed_seconds: 1200,
    } as BlockSession;
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(await screen.findByText(/a changé sur un autre appareil/)).toBeInTheDocument();
    await waitFor(() =>
      expect(within(cardOf('Bloc projet')).getByRole('timer')).toHaveTextContent('20:00'),
    );
  });

  it('goes back to "running" when a pause fails on the network', async () => {
    server.sessions = [row({ id: 's1', item_id: 'bloc' })];
    renderWith(<Harness items={[bloc]} />);
    await ready();
    server.failNext = new TypeError('Failed to fetch');
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(await screen.findByText(/Pas de connexion/)).toBeInTheDocument();
    await waitFor(() => expect(cardOf('Bloc projet')).toHaveTextContent('En cours'));
  });

  it('starts only once on a quick double tap', async () => {
    renderWith(<Harness items={[bloc]} />);
    await ready();
    const start = screen.getByRole('button', { name: 'Démarrer' });
    act(() => {
      fireEvent.click(start);
      fireEvent.click(start);
    });
    await waitFor(() => expect(cardOf('Bloc projet')).toHaveTextContent('En cours'));
    expect(server.log).toEqual(['insert:bloc']);
  });
});

describe('StaleBlockBanner', () => {
  it('shows a block left running yesterday and finishes it with a corrected time', async () => {
    server.sessions = [
      row({
        id: 'old',
        item_id: 'bloc',
        day: '2026-11-30',
        resumed_at: new Date(2026, 10, 30, 22, 0).toISOString(),
      }),
    ];
    renderWith(<StaleBlockBanner today={day} itemsById={itemsById} />);
    const banner = await screen.findByRole('region', { name: 'Bloc encore en cours' });
    expect(banner).toHaveTextContent('Un bloc d’hier est toujours en cours : « Bloc projet ».');
    fireEvent.click(within(banner).getByRole('button', { name: 'Terminer' }));
    const sheet = screen.getByRole('dialog', { name: 'Terminer « Bloc projet »' });
    expect(within(sheet).getByRole('status')).toHaveTextContent('12:00:00');
    for (let i = 0; i < 4; i += 1) {
      fireEvent.click(within(sheet).getByRole('button', { name: 'Retirer 5 minutes' }));
    }
    fireEvent.click(within(sheet).getByRole('button', { name: 'Valider' }));
    await waitFor(() =>
      expect(server.sessions[0]).toMatchObject({
        status: 'done',
        day: '2026-11-30',
        elapsed_seconds: 43_200 - 1200,
      }),
    );
    await waitFor(() => expect(screen.queryByRole('region')).not.toBeInTheDocument());
  });

  it('shows nothing when no earlier block is running', async () => {
    server.sessions = [row({ id: 'now', item_id: 'bloc', day })];
    renderWith(<StaleBlockBanner today={day} itemsById={itemsById} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
