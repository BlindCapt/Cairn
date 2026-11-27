import { Navigate, Outlet } from 'react-router';
import { SessionLoading } from './SessionLoading';
import { useAuth } from './useAuth';

interface GuardProps {
  /** Where to send the user when the guard does not let them through. */
  redirectTo: string;
}

/** Renders the nested routes only for a signed-in user. */
export function RequireAuth({ redirectTo }: GuardProps) {
  const { session, loading } = useAuth();
  if (loading) return <SessionLoading />;
  if (!session) return <Navigate to={redirectTo} replace />;
  return <Outlet />;
}

/** Renders the nested routes only for a signed-out user (the login page). */
export function RequireGuest({ redirectTo }: GuardProps) {
  const { session, loading } = useAuth();
  if (loading) return <SessionLoading />;
  if (session) return <Navigate to={redirectTo} replace />;
  return <Outlet />;
}
