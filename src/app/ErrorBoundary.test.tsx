import { fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from './ErrorBoundary';

function Crash(): never {
  throw new Error('boom');
}

describe('ErrorBoundary', () => {
  it('shows a calm fallback with a reload button instead of a blank screen', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    try {
      render(
        <ErrorBoundary>
          <Crash />
        </ErrorBoundary>,
      );
      expect(screen.getByRole('alert')).toHaveTextContent('Cairn a rencontré un problème');
      expect(screen.queryByText('boom')).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Recharger' }));
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
      consoleError.mockRestore();
    }
  });

  it('renders its children when nothing fails', () => {
    render(
      <ErrorBoundary>
        <p>Contenu</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('Contenu')).toBeInTheDocument();
  });
});
