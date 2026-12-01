import { Navigate, Outlet } from 'react-router';
import { ErrorState } from '@/shared/ui';
import { SessionLoading } from './SessionLoading';
import styles from './SessionLoading.module.css';
import { useAuth } from './useAuth';

interface GuardProps {
  /** Where to send the user when the guard does not let them through. */
  redirectTo: string;
}

/** The session could not be checked (offline): a calm screen, never the login page. */
function StartupErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <main className={styles.centered}>
      <ErrorState
        title="Impossible d’ouvrir Cairn pour l’instant"
        message={message}
        onRetry={onRetry}
      />
    </main>
  );
}

/** Renders the nested routes only for a signed-in user. */
export function RequireAuth({ redirectTo }: GuardProps) {
  const { session, loading, startupError, retry } = useAuth();
  if (loading) return <SessionLoading />;
  if (startupError) return <StartupErrorScreen message={startupError} onRetry={retry} />;
  if (!session) return <Navigate to={redirectTo} replace />;
  return <Outlet />;
}

/** Renders the nested routes only for a signed-out user (the login page). */
export function RequireGuest({ redirectTo }: GuardProps) {
  const { session, loading, startupError, retry } = useAuth();
  if (loading) return <SessionLoading />;
  if (startupError) return <StartupErrorScreen message={startupError} onRetry={retry} />;
  if (session) return <Navigate to={redirectTo} replace />;
  return <Outlet />;
}
