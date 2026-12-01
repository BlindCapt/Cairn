import { Component, type ReactNode } from 'react';
import { Button } from '@/shared/ui';
import styles from './ErrorBoundary.module.css';

/** Full-screen fallback after an unexpected crash: calm message and a way out. */
export function AppErrorFallback() {
  return (
    <div className={styles.screen} role="alert">
      <h1 className={styles.title}>Cairn a rencontré un problème</h1>
      <p className={styles.message}>
        Rien de ce qui a déjà été enregistré n’est perdu. Recharge l’app pour reprendre.
      </p>
      <Button variant="primary" onClick={() => window.location.reload()}>
        Recharger
      </Button>
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Catches rendering errors outside the router (route errors use `errorElement`). */
export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? <AppErrorFallback /> : this.props.children;
  }
}
