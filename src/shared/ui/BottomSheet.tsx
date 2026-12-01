import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { IconButton } from './IconButton';
import { CloseIcon } from './icons';
import { useModalDialog } from './useModalDialog';
import styles from './BottomSheet.module.css';

/** Dragging the sheet down by more than this (px) closes it. */
export const DRAG_CLOSE_THRESHOLD = 80;

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Actions pinned under the content (e.g. "Valider"), always reachable above the keyboard. */
  footer?: ReactNode;
}

/**
 * Keeps the sheet above the on-screen keyboard. Chrome Android resizes the layout
 * (`interactive-widget=resizes-content` in index.html); elsewhere the visual viewport
 * tells how much of the screen the keyboard covers.
 */
function useKeyboardInset(active: boolean) {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!active || !viewport) return;
    const update = () =>
      setInset(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop));
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      setInset(0);
    };
  }, [active]);
  return inset;
}

/**
 * The app's only bottom sheet. Closes with its button, Escape, a tap outside,
 * or by dragging its handle down. Focus is trapped inside, then restored.
 */
export function BottomSheet({ open, onClose, title, children, footer }: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [dragOffset, setDragOffset] = useState(0);
  const dragStart = useRef<number | null>(null);
  const keyboardInset = useKeyboardInset(open);

  useModalDialog(dialogRef, open, onClose);

  if (!open) return null;

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    dragStart.current = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragStart.current === null) return;
    setDragOffset(Math.max(0, event.clientY - dragStart.current));
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragStart.current === null) return;
    const distance = event.clientY - dragStart.current;
    dragStart.current = null;
    setDragOffset(0);
    if (distance > DRAG_CLOSE_THRESHOLD) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.sheet}
      aria-labelledby={titleId}
      data-dragging={dragOffset > 0 || undefined}
      style={{
        // Runtime measurements, not design values.
        transform: dragOffset ? `translateY(${dragOffset}px)` : undefined,
        marginBottom: keyboardInset || undefined,
      }}
      onClick={(event) => {
        // A click on the dialog element itself is a click on the backdrop.
        if (event.target === event.currentTarget) onClose();
      }}
      onFocus={(event) => {
        // Keep the focused field visible once the keyboard has opened.
        const target = event.target;
        if (target instanceof HTMLElement && target.matches('input, textarea, select')) {
          window.setTimeout(() => target.scrollIntoView?.({ block: 'nearest' }), 300);
        }
      }}
    >
      <div className={styles.panel}>
        <div
          className={styles.dragZone}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          data-testid="sheet-drag-handle"
        >
          <span className={styles.handle} aria-hidden="true" />
          <div className={styles.header}>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            <IconButton label="Fermer" icon={<CloseIcon />} onClick={onClose} />
          </div>
        </div>
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </dialog>
  );
}
