import { classifyError, isRetryableError, isUniqueViolation, toUserMessage } from './errors';

const postgrest = (code: string, message = 'error') => ({ code, message, details: '', hint: '' });

describe('classifyError', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['a fetch TypeError (Chrome)', new TypeError('Failed to fetch')],
    [
      'a fetch TypeError (Firefox)',
      new TypeError('NetworkError when attempting to fetch resource.'),
    ],
    ['a fetch TypeError (Safari)', new TypeError('Load failed')],
    ['a postgrest-js network error', postgrest('', 'TypeError: Failed to fetch')],
    ['an auth retryable fetch error', { name: 'AuthRetryableFetchError', message: '', status: 0 }],
  ])('detects %s as a network error', (_label, error) => {
    expect(classifyError(error)).toBe('network');
  });

  it('treats any error as a network error while the browser is offline', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(classifyError(postgrest('23505'))).toBe('network');
  });

  it.each([
    ['an expired JWT', postgrest('PGRST301', 'JWT expired')],
    ['a missing session', { name: 'AuthSessionMissingError', message: 'Auth session missing!' }],
    ['an HTTP 401', { message: 'Unauthorized', status: 401 }],
    ['an unknown refresh token', { name: 'AuthApiError', code: 'refresh_token_not_found' }],
  ])('detects %s as an auth error', (_label, error) => {
    expect(classifyError(error)).toBe('auth');
  });

  it.each([
    ['42501', 'permission'],
    ['23505', 'conflict'],
    ['23514', 'invalid'],
    ['23503', 'invalid'],
    ['22P02', 'invalid'],
    ['PGRST116', 'not_found'],
    ['XX000', 'unknown'],
  ])('maps the Postgres code %s to %s', (code, kind) => {
    expect(classifyError(postgrest(code))).toBe(kind);
  });

  it.each([null, undefined, 'boom', 42, new Error('boom')])(
    'falls back to unknown for %s',
    (error) => {
      expect(classifyError(error)).toBe('unknown');
    },
  );
});

describe('toUserMessage', () => {
  it('gives a calm French message, never the technical one', () => {
    const message = toUserMessage(postgrest('XX000', 'internal error: relation does not exist'));
    expect(message).toBe('Un problème est survenu. Réessaie dans un instant.');
  });

  it('explains network errors', () => {
    expect(toUserMessage(new TypeError('Failed to fetch'))).toMatch(/connexion/);
  });

  it('explains an expired session', () => {
    expect(toUserMessage(postgrest('PGRST301'))).toMatch(/session a expiré/);
  });
});

describe('isRetryableError', () => {
  it('retries network and unknown errors only', () => {
    expect(isRetryableError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isRetryableError(new Error('boom'))).toBe(true);
    expect(isRetryableError(postgrest('PGRST301'))).toBe(false);
    expect(isRetryableError(postgrest('23514'))).toBe(false);
    expect(isRetryableError(postgrest('42501'))).toBe(false);
  });
});

describe('isUniqueViolation', () => {
  it('detects a unique constraint violation', () => {
    expect(isUniqueViolation(postgrest('23505'))).toBe(true);
    expect(isUniqueViolation(postgrest('23514'))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});
