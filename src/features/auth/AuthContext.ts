import type { Session, User } from '@supabase/supabase-js';
import { createContext } from 'react';

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** True until the initial session (from storage or from the magic link URL) is known. */
  loading: boolean;
  /** Error carried back by a magic link that could not sign the user in (expired, already used...). */
  linkError: string | null;
  /** The session could not be restored (e.g. offline with an expired token): French message. */
  startupError: string | null;
  /** Tries to restore the session again after a startup error. */
  retry: () => void;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
