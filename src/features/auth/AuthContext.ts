import type { Session, User } from '@supabase/supabase-js';
import { createContext } from 'react';

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** True until the initial session (from storage or from the magic link URL) is known. */
  loading: boolean;
  /** Error carried back by a magic link that could not sign the user in (expired, already used...). */
  linkError: string | null;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
