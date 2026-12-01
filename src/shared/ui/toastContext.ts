import { createContext, useContext } from 'react';

/** How long a toast stays on screen (ms), e.g. the window to "Annuler" an action. */
export const TOAST_DURATION = 5000;

export interface ToastOptions {
  message: string;
  /** Optional action, usually "Annuler". */
  action?: { label: string; onClick: () => void };
  duration?: number;
}

export interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
  dismissToast: () => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

/** Shows a toast: `showToast({ message, action: { label: 'Annuler', onClick } })`. */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>');
  return context;
}
