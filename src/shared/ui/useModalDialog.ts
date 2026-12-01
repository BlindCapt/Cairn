import { useEffect, useRef, type RefObject } from 'react';

/**
 * Drives a native `<dialog>` as a controlled modal:
 * - `open` → `showModal()` (the browser traps focus and makes the page inert), then focus
 *   goes to the element marked `data-autofocus`, if any (else the browser picks the first one);
 * - Escape → `onClose()` instead of closing on its own, so React stays the source of truth;
 * - on close, focus goes back to the element that had it before opening;
 * - the page behind does not scroll while the dialog is open.
 */
export function useModalDialog(
  ref: RefObject<HTMLDialogElement | null>,
  open: boolean,
  onClose: () => void,
) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;

    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    root.style.overflow = 'hidden';

    function handleCancel(event: Event) {
      event.preventDefault();
      onCloseRef.current();
    }
    dialog.addEventListener('cancel', handleCancel);

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      if (dialog.open) dialog.close();
      root.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [ref, open]);
}
