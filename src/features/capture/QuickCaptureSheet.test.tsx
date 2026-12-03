import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { TodayProvider } from '@/shared/hooks';
import { createTestQueryClient, createWrapper } from '@/test/queryWrapper';
import { QuickCaptureSheet } from './QuickCaptureSheet';

const api = vi.hoisted(() => ({
  returnOverdueCaptures: vi.fn(),
  fetchCaptures: vi.fn(async () => []),
  createCapture: vi.fn(),
  updateCapture: vi.fn(),
  deleteCapture: vi.fn(),
}));
vi.mock('./api', () => api);

function renderSheet() {
  const onClose = vi.fn();
  const Wrapper = createWrapper(createTestQueryClient());
  function Providers({ children }: { children: ReactNode }) {
    return (
      <Wrapper>
        <TodayProvider>{children}</TodayProvider>
      </Wrapper>
    );
  }
  render(<QuickCaptureSheet open onClose={onClose} />, { wrapper: Providers });
  return { onClose, field: screen.getByLabelText('Noter un truc') };
}

beforeEach(() => {
  vi.clearAllMocks();
  api.createCapture.mockImplementation(async (text: string) => ({ id: 'c', text }));
});

describe('QuickCaptureSheet', () => {
  it('focuses the field and keeps "Ajouter" disabled for blank text', () => {
    const { field } = renderSheet();
    expect(field).toHaveFocus();
    const add = screen.getByRole('button', { name: 'Ajouter' });
    expect(add).toBeDisabled();
    fireEvent.change(field, { target: { value: '   ' } });
    expect(add).toBeDisabled();
  });

  it('adds with Enter (form submit), closes and confirms with a toast', async () => {
    const { field, onClose } = renderSheet();
    fireEvent.change(field, { target: { value: '  Croquettes chiot ' } });
    fireEvent.submit(field.closest('form') as HTMLFormElement);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.createCapture).toHaveBeenCalledWith('Croquettes chiot');
    expect(screen.getByText('Ajouté à la Capture')).toBeInTheDocument();
  });

  it('stays open and empties the field with "Ajouter une autre"', async () => {
    const { field, onClose } = renderSheet();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ajouter une autre' }));
    fireEvent.change(field, { target: { value: 'Une idée' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
    await waitFor(() => expect(field).toHaveValue(''));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('shows the length limit with a counter', () => {
    const { field } = renderSheet();
    expect(field).toHaveAttribute('maxLength', '500');
    fireEvent.change(field, { target: { value: 'abc' } });
    expect(screen.getByText('3 / 500')).toBeInTheDocument();
  });

  it('offline: a clear message, and the text is still there', async () => {
    api.createCapture.mockRejectedValue(new TypeError('Failed to fetch'));
    const { field, onClose } = renderSheet();
    fireEvent.change(field, { target: { value: 'Rappeler le garage' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
    const dialog = screen.getByRole('dialog');
    await waitFor(() => expect(within(dialog).getByText(/Pas de connexion/)).toBeInTheDocument());
    expect(field).toHaveValue('Rappeler le garage');
    expect(onClose).not.toHaveBeenCalled();
  });
});
