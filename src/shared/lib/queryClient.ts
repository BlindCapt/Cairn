import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { classifyError, isRetryableError } from './errors';

/** Retries after a failed query: network or unknown errors only, at most twice. */
export const MAX_QUERY_RETRIES = 2;

interface QueryClientOptions {
  /** Called when a request fails because the session is no longer valid. */
  onAuthError?: () => void;
}

/**
 * The app's server cache.
 *
 * Query key convention (see docs/architecture.md): `[feature, entity, ...params]`,
 * with the local day as the last parameter for day-scoped data, e.g. `['today', 'checks', '2026-12-01']`.
 */
export function createQueryClient({ onAuthError }: QueryClientOptions = {}): QueryClient {
  function handleError(error: unknown) {
    if (classifyError(error) === 'auth') onAuthError?.();
  }

  return new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        // Coming back to the app (or back online) reloads the data: the database is the source of truth.
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        staleTime: 30_000,
        retry: (failureCount, error) => failureCount < MAX_QUERY_RETRIES && isRetryableError(error),
      },
      mutations: {
        // Writes are never replayed silently: the user sees the failure and retries.
        retry: false,
      },
    },
  });
}
