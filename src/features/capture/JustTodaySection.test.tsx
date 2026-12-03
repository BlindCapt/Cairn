import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import { JustTodaySection } from './JustTodaySection';
import { captureDb, makeCapture, serveCaptures } from './testServer';

vi.mock('./api', async () => (await import('./testServer')).captureApi);

const today = '2026-12-01';

function renderSection() {
  render(<JustTodaySection today={today} />, { wrapper: createWrapper(createTestQueryClient()) });
}

// done_at comes from the clock: pin it to `today`, or "done today" depends on the real date.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 1, 10, 0));
});
afterEach(() => vi.useRealTimers());

describe('JustTodaySection', () => {
  it('is hidden when there is nothing for today', async () => {
    serveCaptures([
      makeCapture(),
      makeCapture({ id: 'tomorrow', status: 'planned', planned_date: '2026-12-02' }),
    ]);
    renderSection();
    await waitFor(() => expect(screen.queryByRole('heading')).not.toBeInTheDocument());
  });

  it('checks a task (done) and unchecks it (planned for today again)', async () => {
    serveCaptures([
      makeCapture({ text: 'Rappeler la mutuelle', status: 'planned', planned_date: today }),
    ]);
    renderSection();
    const box = await screen.findByRole('checkbox', { name: 'Rappeler la mutuelle' });
    fireEvent.click(box);
    await waitFor(() =>
      expect(captureDb.rows[0]).toMatchObject({ status: 'done', planned_date: null }),
    );
    expect(box).toBeChecked(); // stays visible, checked
    fireEvent.click(box);
    await waitFor(() =>
      expect(captureDb.rows[0]).toMatchObject({
        status: 'planned',
        planned_date: today,
        done_at: null,
      }),
    );
  });

  it('removes a task from today (back to the Capture), with Annuler', async () => {
    serveCaptures([makeCapture({ text: 'Colis', status: 'planned', planned_date: today })]);
    renderSection();
    fireEvent.click(await screen.findByRole('button', { name: 'Retirer « Colis » d’aujourd’hui' }));
    await waitFor(() =>
      expect(captureDb.rows[0]).toMatchObject({ status: 'inbox', planned_date: null }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Annuler' }));
    await waitFor(() =>
      expect(captureDb.rows[0]).toMatchObject({ status: 'planned', planned_date: today }),
    );
  });

  it('rolls back a check that failed, with a calm message', async () => {
    serveCaptures([makeCapture({ text: 'Colis', status: 'planned', planned_date: today })]);
    renderSection();
    const box = await screen.findByRole('checkbox', { name: 'Colis' });
    captureDb.failNextWrite = new TypeError('Failed to fetch');
    fireEvent.click(box);
    expect(await screen.findByText(/Pas de connexion/)).toBeInTheDocument();
    await waitFor(() => expect(box).not.toBeChecked());
  });

  it('lists a task planned for tomorrow on the next day', async () => {
    serveCaptures([makeCapture({ text: 'Demain', status: 'planned', planned_date: '2026-12-02' })]);
    render(<JustTodaySection today="2026-12-02" />, {
      wrapper: createWrapper(createTestQueryClient()),
    });
    const list = await screen.findByRole('list', { name: 'Juste aujourd’hui' });
    expect(within(list).getByRole('checkbox', { name: 'Demain' })).toBeInTheDocument();
  });
});
