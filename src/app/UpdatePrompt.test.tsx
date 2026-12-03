import { fireEvent, render, screen } from '@testing-library/react';
import { UPDATE_CHECK_INTERVAL, UpdatePrompt } from './UpdatePrompt';

const sw = vi.hoisted(() => ({
  needRefresh: false,
  setNeedRefresh: vi.fn(),
  updateServiceWorker: vi.fn(async () => {}),
  options: null as null | { onRegisteredSW?: (url: string, registration: unknown) => void },
}));

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: (options: typeof sw.options) => {
    sw.options = options;
    return {
      needRefresh: [sw.needRefresh, sw.setNeedRefresh],
      offlineReady: [false, () => {}],
      updateServiceWorker: sw.updateServiceWorker,
    };
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  sw.needRefresh = false;
});

describe('UpdatePrompt', () => {
  it('shows nothing while the app is up to date', () => {
    render(<UpdatePrompt />);
    expect(screen.queryByText(/Nouvelle version/)).not.toBeInTheDocument();
  });

  it('offers to reload when a new version is ready, and never reloads by itself', () => {
    sw.needRefresh = true;
    render(<UpdatePrompt />);
    expect(screen.getByRole('status')).toHaveTextContent('Nouvelle version disponible.');
    expect(sw.updateServiceWorker).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Recharger' }));
    expect(sw.updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('can be dismissed until later', () => {
    sw.needRefresh = true;
    render(<UpdatePrompt />);
    fireEvent.click(screen.getByRole('button', { name: 'Plus tard' }));
    expect(sw.setNeedRefresh).toHaveBeenCalledWith(false);
  });

  it('checks for a new version every hour and when the app comes back', () => {
    vi.useFakeTimers();
    try {
      render(<UpdatePrompt />);
      const registration = { update: vi.fn(async () => {}) };
      sw.options?.onRegisteredSW?.('/sw.js', registration);
      vi.advanceTimersByTime(UPDATE_CHECK_INTERVAL);
      expect(registration.update).toHaveBeenCalledTimes(1);
      document.dispatchEvent(new Event('visibilitychange'));
      expect(registration.update).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
