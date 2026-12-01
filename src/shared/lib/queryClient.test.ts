import { createQueryClient, MAX_QUERY_RETRIES } from './queryClient';

const expired = Object.assign(new Error('JWT expired'), { code: 'PGRST301' });

describe('createQueryClient', () => {
  it('reloads on focus and on reconnect', () => {
    const queries = createQueryClient().getDefaultOptions().queries;
    expect(queries?.refetchOnWindowFocus).toBe(true);
    expect(queries?.refetchOnReconnect).toBe(true);
  });

  it('retries network errors a limited number of times, never auth or validation errors', () => {
    const retry = createQueryClient().getDefaultOptions().queries?.retry;
    if (typeof retry !== 'function') throw new Error('retry should be a function');
    const network = new TypeError('Failed to fetch');
    expect(retry(0, network)).toBe(true);
    expect(retry(MAX_QUERY_RETRIES, network)).toBe(false);
    expect(retry(0, expired)).toBe(false);
    expect(retry(0, Object.assign(new Error('check'), { code: '23514' }))).toBe(false);
  });

  it('never retries mutations', () => {
    expect(createQueryClient().getDefaultOptions().mutations?.retry).toBe(false);
  });

  it('calls onAuthError when a query fails because the session expired', async () => {
    const onAuthError = vi.fn();
    const client = createQueryClient({ onAuthError });
    await client
      .fetchQuery({ queryKey: ['test'], queryFn: () => Promise.reject(expired), retry: false })
      .catch(() => undefined);
    expect(onAuthError).toHaveBeenCalledTimes(1);
  });

  it('calls onAuthError when a mutation fails because the session expired', async () => {
    const onAuthError = vi.fn();
    const client = createQueryClient({ onAuthError });
    await client
      .getMutationCache()
      .build(client, { mutationFn: () => Promise.reject(expired) })
      .execute(undefined)
      .catch(() => undefined);
    expect(onAuthError).toHaveBeenCalledTimes(1);
  });

  it('does not call onAuthError for other errors', async () => {
    const onAuthError = vi.fn();
    const client = createQueryClient({ onAuthError });
    await client
      .fetchQuery({
        queryKey: ['test'],
        queryFn: () => Promise.reject(new TypeError('Failed to fetch')),
        retry: false,
      })
      .catch(() => undefined);
    expect(onAuthError).not.toHaveBeenCalled();
  });
});
