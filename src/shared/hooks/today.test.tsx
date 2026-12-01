import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { TODAY_CHECK_INTERVAL, useToday } from './today';
import { TodayProvider } from './TodayProvider';

function ShowToday() {
  return <p>{useToday()}</p>;
}

function renderWithProvider() {
  const queryClient = new QueryClient();
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  render(
    <QueryClientProvider client={queryClient}>
      <TodayProvider>
        <ShowToday />
      </TodayProvider>
    </QueryClientProvider>,
  );
  return { invalidate };
}

describe('useToday', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('gives the local date', () => {
    vi.setSystemTime(new Date(2026, 11, 1, 0, 15)); // UTC is still 30 November
    renderWithProvider();
    expect(screen.getByText('2026-12-01')).toBeInTheDocument();
  });

  it('moves to the next day at midnight with the app open, and invalidates the cache', () => {
    vi.setSystemTime(new Date(2026, 11, 1, 23, 59, 30));
    const { invalidate } = renderWithProvider();
    expect(screen.getByText('2026-12-01')).toBeInTheDocument();
    expect(invalidate).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(TODAY_CHECK_INTERVAL));
    expect(screen.getByText('2026-12-02')).toBeInTheDocument();
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it('does not invalidate anything while the day stays the same', () => {
    vi.setSystemTime(new Date(2026, 11, 1, 10, 0));
    const { invalidate } = renderWithProvider();
    act(() => vi.advanceTimersByTime(TODAY_CHECK_INTERVAL * 10));
    expect(screen.getByText('2026-12-01')).toBeInTheDocument();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('catches up when the app comes back to the foreground on a later day', () => {
    vi.setSystemTime(new Date(2026, 11, 1, 22, 0));
    const { invalidate } = renderWithProvider();
    // The phone slept: timers did not run, but the clock moved on.
    vi.setSystemTime(new Date(2026, 11, 2, 7, 30));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.getByText('2026-12-02')).toBeInTheDocument();
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it('handles the autumn clock change night (25 hours long)', () => {
    vi.setSystemTime(new Date(2026, 9, 25, 23, 59, 30));
    renderWithProvider();
    act(() => vi.advanceTimersByTime(TODAY_CHECK_INTERVAL));
    expect(screen.getByText('2026-10-26')).toBeInTheDocument();
  });

  it('requires the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<ShowToday />)).toThrow(/TodayProvider/);
    spy.mockRestore();
  });
});
