import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { makeItem } from '@/test/factories';
import { BlockCard, type BlockCardProps } from './BlockCard';
import type { BlockSession } from './domain';
import { FinishBlockSheet } from './FinishBlockSheet';

const T0 = new Date(2026, 11, 1, 9, 0, 0);

/** Lets pending promises settle (waitFor would wait on the faked clock). */
const flush = () =>
  act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
const block = makeItem({
  id: 'bloc',
  label: 'Bloc projet',
  type: 'block',
  duration_min: 90,
  note_fields: ['Où j’en suis'],
});

function session(overrides: Partial<BlockSession> = {}): BlockSession {
  return {
    id: 's1',
    user_id: 'u',
    item_id: 'bloc',
    day: '2026-12-01',
    status: 'running',
    elapsed_seconds: 0,
    resumed_at: T0.toISOString(),
    note: null,
    started_at: T0.toISOString(),
    ended_at: null,
    updated_at: T0.toISOString(),
    ...overrides,
  };
}

function renderCard(props: Partial<BlockCardProps> = {}) {
  const handlers = { onStart: vi.fn(), onPause: vi.fn(), onFinish: vi.fn(), onReopen: vi.fn() };
  render(
    <BlockCard
      item={block}
      level="minimum"
      session={null}
      lastNote={null}
      today="2026-12-01"
      busy={false}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
});
afterEach(() => vi.useRealTimers());

describe('BlockCard', () => {
  it('shows a block to do with its level, indicative duration and written status', () => {
    const { onStart } = renderCard();
    const card = screen.getByRole('article', { name: 'Bloc projet' });
    expect(card).toHaveTextContent('Minimum · ~1 h 30');
    expect(card).toHaveTextContent('À faire');
    fireEvent.click(screen.getByRole('button', { name: 'Démarrer' }));
    expect(onStart).toHaveBeenCalled();
  });

  it('runs a live chrono computed from the timestamps', () => {
    renderCard({ session: session({ elapsed_seconds: 600 }) });
    expect(screen.getByRole('timer')).toHaveTextContent('10:00');
    act(() => vi.advanceTimersByTime(65_000));
    expect(screen.getByRole('timer')).toHaveTextContent('11:05');
    expect(screen.getByRole('article')).toHaveTextContent('En cours');
  });

  it('shows the right time after the phone slept 40 minutes (no tick ran)', () => {
    renderCard({ session: session() });
    vi.setSystemTime(new Date(T0.getTime() + 40 * 60_000));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.getByRole('timer')).toHaveTextContent('40:00');
  });

  it('offers Pause and Terminer while running, Reprendre and Terminer while paused', () => {
    const running = renderCard({ session: session() });
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    fireEvent.click(screen.getByRole('button', { name: 'Terminer' }));
    expect(running.onPause).toHaveBeenCalled();
    expect(running.onFinish).toHaveBeenCalled();
  });

  it('keeps the time while paused', () => {
    const { onStart } = renderCard({
      session: session({ status: 'paused', resumed_at: null, elapsed_seconds: 905 }),
    });
    act(() => vi.advanceTimersByTime(600_000));
    expect(screen.getByRole('timer')).toHaveTextContent('15:05');
    expect(screen.getByRole('article')).toHaveTextContent('En pause');
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre' }));
    expect(onStart).toHaveBeenCalled();
  });

  it('shows a done block with its total and offers to reopen it', () => {
    const { onReopen } = renderCard({
      session: session({ status: 'done', resumed_at: null, elapsed_seconds: 5460 }),
    });
    expect(screen.getByRole('article')).toHaveTextContent('Fait');
    expect(screen.getByText('Temps : 1 h 31')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Rouvrir' }));
    expect(onReopen).toHaveBeenCalled();
  });

  it('shows the last note with "Hier"', () => {
    renderCard({
      lastNote: {
        day: '2026-11-30',
        note: [{ label: 'Où j’en suis', value: 'Tester le paiement' }],
      },
    });
    expect(screen.getByText('Dernière note · Hier')).toBeInTheDocument();
    expect(screen.getByText('Tester le paiement')).toBeInTheDocument();
  });

  it('disables its actions while an action is saved (no double start)', () => {
    renderCard({ busy: true });
    expect(screen.getByRole('button', { name: 'Démarrer' })).toBeDisabled();
  });
});

describe('FinishBlockSheet', () => {
  function renderSheet(
    s: BlockSession = session({ elapsed_seconds: 2400, resumed_at: T0.toISOString() }),
  ) {
    const onSubmit = vi.fn(async () => undefined);
    render(
      <FinishBlockSheet
        open
        label="Bloc projet"
        session={s}
        noteFields={block.note_fields}
        onCancel={() => {}}
        onSubmit={onSubmit}
      />,
    );
    return { onSubmit, sheet: screen.getByRole('dialog', { name: 'Terminer « Bloc projet »' }) };
  }

  it('keeps the chrono running while the note is typed', () => {
    const { sheet } = renderSheet();
    expect(within(sheet).getByRole('status')).toHaveTextContent('40:00');
    act(() => vi.advanceTimersByTime(30_000));
    expect(within(sheet).getByRole('status')).toHaveTextContent('40:30');
  });

  it('corrects the time by 5-minute steps and saves it with the note', async () => {
    const { onSubmit, sheet } = renderSheet();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Retirer 5 minutes' }));
    fireEvent.click(within(sheet).getByRole('button', { name: 'Retirer 5 minutes' }));
    expect(within(sheet).getByRole('status')).toHaveTextContent('30:00');
    act(() => vi.advanceTimersByTime(60_000));
    expect(within(sheet).getByRole('status')).toHaveTextContent('30:00'); // corrected: no longer live
    fireEvent.change(within(sheet).getByLabelText('Où j’en suis'), {
      target: { value: ' Paiement ' },
    });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Valider' }));
    await flush();
    expect(onSubmit).toHaveBeenCalledWith(1800, [{ label: 'Où j’en suis', value: 'Paiement' }]);
  });

  it('allows a time corrected to 0, never below', async () => {
    const { onSubmit, sheet } = renderSheet(
      session({ status: 'paused', resumed_at: null, elapsed_seconds: 420 }),
    );
    const minus = within(sheet).getByRole('button', { name: 'Retirer 5 minutes' });
    fireEvent.click(minus);
    fireEvent.click(minus);
    expect(within(sheet).getByRole('status')).toHaveTextContent('0:00');
    expect(minus).toBeDisabled();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Valider' }));
    await flush();
    expect(onSubmit).toHaveBeenCalledWith(0, null);
  });

  it('prefills the kept note of a reopened block', () => {
    const { sheet } = renderSheet(
      session({
        status: 'paused',
        resumed_at: null,
        note: [{ label: 'Où j’en suis', value: 'Avant' }],
      }),
    );
    expect(within(sheet).getByLabelText('Où j’en suis')).toHaveValue('Avant');
  });

  it('keeps the sheet open with the input when saving fails', async () => {
    const onSubmit = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    render(
      <FinishBlockSheet
        open
        label="Bloc projet"
        session={session()}
        noteFields={['Où j’en suis']}
        onCancel={() => {}}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.change(screen.getByLabelText('Où j’en suis'), { target: { value: 'Paiement' } });
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    await flush();
    expect(screen.getByRole('alert')).toHaveTextContent('Pas de connexion');
    expect(screen.getByLabelText('Où j’en suis')).toHaveValue('Paiement');
  });
});
