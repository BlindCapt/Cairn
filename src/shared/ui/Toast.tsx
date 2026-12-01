import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TOAST_DURATION, ToastContext, type ToastOptions } from './toastContext';
import styles from './Toast.module.css';

interface ToastState extends ToastOptions {
  id: number;
}

/**
 * Global toasts: one at a time (a new one replaces the current one), announced politely.
 * The timer pauses while the pointer or the focus is on the toast.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [paused, setPaused] = useState(false);
  const nextId = useRef(0);

  const showToast = useCallback((options: ToastOptions) => {
    nextId.current += 1;
    setToast({ ...options, id: nextId.current });
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast || paused) return;
    const timer = window.setTimeout(() => setToast(null), toast.duration ?? TOAST_DURATION);
    return () => window.clearTimeout(timer);
  }, [toast, paused]);

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* The live region stays mounted so screen readers announce new messages. */}
      <div className={styles.region} role="status" aria-live="polite">
        {toast && (
          <div
            key={toast.id}
            className={styles.toast}
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <p className={styles.message}>{toast.message}</p>
            {toast.action && (
              <button
                type="button"
                className={styles.action}
                onClick={() => {
                  // Close first: the action may show a new toast, which must stay.
                  setToast(null);
                  setPaused(false);
                  toast.action?.onClick();
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
