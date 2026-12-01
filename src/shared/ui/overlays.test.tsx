import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { BottomSheet, DRAG_CLOSE_THRESHOLD } from './BottomSheet';
import { ConfirmDialog } from './ConfirmDialog';
import { ToastProvider } from './Toast';
import { TOAST_DURATION, useToast } from './toastContext';

function pressEscape(dialog: HTMLElement) {
  // What the browser does on Escape: a cancelable `cancel` event on the dialog.
  fireEvent(dialog, new Event('cancel', { cancelable: true }));
}

describe('BottomSheet', () => {
  function SheetDemo() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Ouvrir
        </button>
        <BottomSheet
          open={open}
          onClose={() => setOpen(false)}
          title="Nouvelle capture"
          footer={<button type="button">Ajouter</button>}
        >
          <label>
            Texte
            <input />
          </label>
        </BottomSheet>
      </>
    );
  }

  function openSheet() {
    render(<SheetDemo />);
    const trigger = screen.getByRole('button', { name: 'Ouvrir' });
    trigger.focus();
    fireEvent.click(trigger);
    return { trigger, sheet: screen.getByRole('dialog', { name: 'Nouvelle capture' }) };
  }

  it('opens as a modal dialog named by its title, with its content and footer', () => {
    const { sheet } = openSheet();
    expect(sheet).toHaveAttribute('open');
    expect(screen.getByLabelText('Texte')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajouter' })).toBeInTheDocument();
  });

  it('closes with its close button and gives focus back to the trigger', () => {
    const { trigger } = openSheet();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes with Escape and gives focus back to the trigger', () => {
    const { trigger, sheet } = openSheet();
    pressEscape(sheet);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes on a tap outside (the backdrop)', () => {
    const { sheet } = openSheet();
    fireEvent.click(sheet);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('stays open on a tap inside', () => {
    openSheet();
    fireEvent.click(screen.getByLabelText('Texte'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('closes when dragged down past the threshold', () => {
    openSheet();
    const handle = screen.getByTestId('sheet-drag-handle');
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 100 + DRAG_CLOSE_THRESHOLD + 20, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 100 + DRAG_CLOSE_THRESHOLD + 20, pointerId: 1 });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('springs back when the drag is short', () => {
    openSheet();
    const handle = screen.getByTestId('sheet-drag-handle');
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 100 + DRAG_CLOSE_THRESHOLD / 2, pointerId: 1 });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('locks the page scroll while open', () => {
    openSheet();
    expect(document.documentElement.style.overflow).toBe('hidden');
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(document.documentElement.style.overflow).toBe('');
  });
});

describe('ConfirmDialog', () => {
  function renderDialog() {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Supprimer ce profil ?"
        message="Lundi et mardi n’auront plus de profil."
        confirmLabel="Supprimer"
        tone="danger"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    return { onConfirm, onCancel };
  }

  it('is an alert dialog with its title and message', () => {
    renderDialog();
    const dialog = screen.getByRole('alertdialog', { name: 'Supprimer ce profil ?' });
    expect(dialog).toHaveAccessibleDescription('Lundi et mardi n’auront plus de profil.');
  });

  it('puts the initial focus on the safe choice', () => {
    renderDialog();
    expect(screen.getByRole('button', { name: 'Annuler' })).toHaveFocus();
  });

  it('confirms', () => {
    const { onConfirm, onCancel } = renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels with the button or Escape', () => {
    const { onConfirm, onCancel } = renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    pressEscape(screen.getByRole('alertdialog'));
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('can disable only the confirm button', () => {
    render(
      <ConfirmDialog
        open
        title="T"
        message="M"
        confirmLabel="OK"
        confirmDisabled
        onConfirm={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'OK' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeEnabled();
  });

  it('renders nothing when closed', () => {
    render(
      <ConfirmDialog
        open={false}
        title="T"
        message="M"
        confirmLabel="OK"
        onConfirm={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function ArchiveDemo({ onUndo }: { onUndo: () => void }) {
    const { showToast } = useToast();
    return (
      <button
        type="button"
        onClick={() =>
          showToast({ message: 'Capture traitée', action: { label: 'Annuler', onClick: onUndo } })
        }
      >
        Traité
      </button>
    );
  }

  function renderDemo() {
    const onUndo = vi.fn();
    render(
      <ToastProvider>
        <ArchiveDemo onUndo={onUndo} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Traité' }));
    return { onUndo };
  }

  it('announces the message in a polite live region', () => {
    renderDemo();
    expect(screen.getByRole('status')).toHaveTextContent('Capture traitée');
  });

  it('runs "Annuler" and closes', () => {
    const { onUndo } = renderDemo();
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Capture traitée')).not.toBeInTheDocument();
  });

  it('disappears after its duration, and "Annuler" is no longer offered', () => {
    const { onUndo } = renderDemo();
    act(() => vi.advanceTimersByTime(TOAST_DURATION - 1));
    expect(screen.getByText('Capture traitée')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('Capture traitée')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Annuler' })).not.toBeInTheDocument();
    expect(onUndo).not.toHaveBeenCalled();
  });

  it('pauses while focused, so "Annuler" stays reachable with the keyboard', () => {
    renderDemo();
    act(() => screen.getByRole('button', { name: 'Annuler' }).focus());
    act(() => vi.advanceTimersByTime(TOAST_DURATION * 3));
    expect(screen.getByText('Capture traitée')).toBeInTheDocument();
  });

  it('replaces the current toast with a new one and restarts the timer', () => {
    renderDemo();
    act(() => vi.advanceTimersByTime(TOAST_DURATION - 1000));
    fireEvent.click(screen.getByRole('button', { name: 'Traité' }));
    act(() => vi.advanceTimersByTime(TOAST_DURATION - 1));
    expect(screen.getAllByText('Capture traitée')).toHaveLength(1);
  });

  it('keeps a toast shown by the action itself', () => {
    function ChainDemo() {
      const { showToast } = useToast();
      return (
        <button
          type="button"
          onClick={() =>
            showToast({
              message: 'Archivé',
              action: { label: 'Annuler', onClick: () => showToast({ message: 'Annulé' }) },
            })
          }
        >
          Archiver
        </button>
      );
    }
    render(
      <ToastProvider>
        <ChainDemo />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Archiver' }));
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.getByRole('status')).toHaveTextContent('Annulé');
    expect(screen.queryByText('Archivé')).not.toBeInTheDocument();
  });

  it('requires the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<ArchiveDemo onUndo={() => {}} />)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });
});
