import type { Session } from '@supabase/supabase-js';
import { vi } from 'vitest';

/**
 * In-memory stand-in for the Supabase client, for tests.
 * Usage: `vi.mock('@/shared/lib/supabase', () => ({ supabase: mockSupabase.client }))`
 * after `vi.hoisted(() => ...)` creation (see the router tests).
 */
export interface QueryResult {
  data: unknown;
  error: unknown;
  count?: number | null;
}

/** A chainable stand-in for the query builder: every method returns it, awaiting gives `result`. */
function queryBuilder(result: QueryResult = { data: [], error: null, count: 0 }) {
  const builder: Record<string, unknown> = {};
  for (const method of ['select', 'insert', 'update', 'delete', 'eq', 'in', 'order', 'single']) {
    builder[method] = () => builder;
  }
  builder.then = (resolve: (value: QueryResult) => unknown, reject: (error: unknown) => unknown) =>
    Promise.resolve(result).then(resolve, reject);
  return builder;
}

export function createSupabaseMock() {
  let session: Session | null = null;
  let sessionError: unknown = null;
  const tableResults = new Map<string, QueryResult>();
  const listeners = new Set<(event: string, session: Session | null) => void>();

  const client = {
    auth: {
      getSession: vi.fn(async () =>
        sessionError
          ? { data: { session: null }, error: sessionError }
          : { data: { session }, error: null },
      ),
      onAuthStateChange: vi.fn((callback: (event: string, session: Session | null) => void) => {
        listeners.add(callback);
        return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
      }),
      signInWithOtp: vi.fn(async () => ({ data: {}, error: null as unknown })),
      signOut: vi.fn(async () => {
        session = null;
        listeners.forEach((listener) => listener('SIGNED_OUT', null));
        return { error: null };
      }),
    },
    rpc: vi.fn(async () => ({ data: 0, error: null })),
    // Table queries: an empty result by default. Override `from` in a test for other data.
    from: vi.fn((table: string) => queryBuilder(tableResults.get(table))),
  };

  return {
    client,
    /** Sets the session returned by `getSession()` (call before rendering). */
    setSession(next: Session | null) {
      session = next;
    },
    /** Makes `getSession()` fail (e.g. offline with an expired token), or succeed again with null. */
    setSessionError(error: unknown) {
      sessionError = error;
    },
    /** Sets what queries on `table` resolve to. */
    setTableResult(table: string, result: QueryResult) {
      tableResults.set(table, result);
    },
    /** Emits an auth event to the `onAuthStateChange` listeners (e.g. `SIGNED_OUT`). */
    emit(event: string, next: Session | null) {
      session = next;
      listeners.forEach((listener) => listener(event, next));
    },
  };
}

export const fakeSession = {
  access_token: 'token',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: { id: 'user-1', email: 'test@example.com' },
} as unknown as Session;
