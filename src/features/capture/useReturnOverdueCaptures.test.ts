import { renderHook, waitFor } from '@testing-library/react';
import { createWrapper } from '@/test/queryWrapper';
import { useReturnOverdueCaptures } from './useReturnOverdueCaptures';

const returnOverdueCaptures = vi.hoisted(() => vi.fn(async () => 0));
vi.mock('./api', () => ({ returnOverdueCaptures }));

describe('useReturnOverdueCaptures', () => {
  beforeEach(() => returnOverdueCaptures.mockClear());

  it('runs once per day, and again when the day changes', () => {
    const { rerender } = renderHook(({ today }) => useReturnOverdueCaptures('user-1', today), {
      initialProps: { today: '2026-12-01' },
      wrapper: createWrapper(),
    });
    rerender({ today: '2026-12-01' });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(returnOverdueCaptures).toHaveBeenCalledTimes(1);
    expect(returnOverdueCaptures).toHaveBeenLastCalledWith('2026-12-01');

    rerender({ today: '2026-12-02' });
    expect(returnOverdueCaptures).toHaveBeenCalledTimes(2);
    expect(returnOverdueCaptures).toHaveBeenLastCalledWith('2026-12-02');
  });

  it('does nothing while signed out', () => {
    renderHook(() => useReturnOverdueCaptures(undefined, '2026-12-01'), {
      wrapper: createWrapper(),
    });
    expect(returnOverdueCaptures).not.toHaveBeenCalled();
  });

  it('tries again when the app comes back to the foreground after a failure', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    returnOverdueCaptures.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderHook(() => useReturnOverdueCaptures('user-1', '2026-12-01'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(warn).toHaveBeenCalled());
    document.dispatchEvent(new Event('visibilitychange'));
    expect(returnOverdueCaptures).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});

describe('useReturnOverdueCaptures and the Capture list', () => {
  it('refreshes the captures when tasks came back', async () => {
    const { createTestQueryClient } = await import('@/test/queryWrapper');
    const client = createTestQueryClient();
    client.setQueryData(['captures', 'list', '2026-12-01'], []);
    returnOverdueCaptures.mockResolvedValueOnce(2);
    renderHook(() => useReturnOverdueCaptures('user-1', '2026-12-01'), {
      wrapper: createWrapper(client),
    });
    await waitFor(() =>
      expect(client.getQueryState(['captures', 'list', '2026-12-01'])?.isInvalidated).toBe(true),
    );
  });
});
