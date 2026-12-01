/**
 * Turns any error (Supabase, network, code) into a category and a calm French message.
 * The single place where technical errors become user-facing text.
 */

export type ErrorKind =
  'network' | 'auth' | 'permission' | 'conflict' | 'invalid' | 'not_found' | 'unknown';

const MESSAGES: Record<ErrorKind, string> = {
  network: 'Pas de connexion pour l’instant. Vérifie ton réseau, puis réessaie.',
  auth: 'Ta session a expiré. Reconnecte-toi pour continuer.',
  permission: 'Cette action n’est pas autorisée. Recharge l’app, puis réessaie.',
  conflict: 'Cette modification entre en conflit avec une autre. Recharge, puis réessaie.',
  invalid: 'Certaines valeurs ne sont pas acceptées. Vérifie la saisie, puis réessaie.',
  not_found: 'Cet élément n’existe plus. Il a peut-être été supprimé depuis un autre appareil.',
  unknown: 'Un problème est survenu. Réessaie dans un instant.',
};

// Messages of a failed `fetch` (Chrome, Firefox, Safari), sometimes prefixed by
// postgrest-js as "TypeError: ...".
const NETWORK_MESSAGE = /failed to fetch|networkerror|load failed|network request failed/i;

const AUTH_CODES = new Set([
  'PGRST301', // JWT expired or invalid
  'PGRST302', // anonymous access disabled
  'session_expired',
  'session_not_found',
  'refresh_token_not_found',
  'refresh_token_already_used',
  'bad_jwt',
]);
const AUTH_NAMES = new Set(['AuthSessionMissingError', 'AuthInvalidTokenResponseError']);

interface ErrorFields {
  name?: unknown;
  message?: unknown;
  code?: unknown;
  status?: unknown;
}

function fieldsOf(error: unknown): ErrorFields {
  return typeof error === 'object' && error !== null ? (error as ErrorFields) : {};
}

function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/** Sorts an error into a category the interface knows how to explain. */
export function classifyError(error: unknown): ErrorKind {
  const { name, message, code, status } = fieldsOf(error);
  const text = typeof message === 'string' ? message : '';
  const codeText = typeof code === 'string' ? code : '';

  if (
    name === 'AuthRetryableFetchError' ||
    (name === 'TypeError' && NETWORK_MESSAGE.test(text)) ||
    NETWORK_MESSAGE.test(text) ||
    isOffline()
  ) {
    return 'network';
  }

  if (
    AUTH_CODES.has(codeText) ||
    (typeof name === 'string' && AUTH_NAMES.has(name)) ||
    status === 401 ||
    /jwt expired/i.test(text)
  ) {
    return 'auth';
  }

  if (codeText === '42501' || status === 403) return 'permission';
  if (codeText === '23505') return 'conflict';
  if (codeText === 'PGRST116' || status === 404) return 'not_found';
  // 23xxx: integrity constraints (check, not null, foreign key); 22xxx: invalid data.
  if (/^2[23]/.test(codeText) || status === 400) return 'invalid';
  return 'unknown';
}

/** The French message to show for an error. */
export function toUserMessage(error: unknown): string {
  return MESSAGES[classifyError(error)];
}

/** Whether trying again later may succeed (network or unknown server hiccup). */
export function isRetryableError(error: unknown): boolean {
  const kind = classifyError(error);
  return kind === 'network' || kind === 'unknown';
}

/**
 * A unique constraint refused the write: the row already exists (e.g. checked from
 * another device). Callers usually treat it as a success and reload.
 */
export function isUniqueViolation(error: unknown): boolean {
  return fieldsOf(error).code === '23505';
}
