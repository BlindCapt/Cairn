import type { AuthError } from '@supabase/supabase-js';

const RATE_LIMIT_CODES = new Set(['over_email_send_rate_limit', 'over_request_rate_limit']);

type SignInError = Pick<AuthError, 'code' | 'status' | 'message'>;

/** Turns a `signInWithOtp` error into a readable French message. */
export function getSignInErrorMessage(error: SignInError): string {
  const isRateLimited =
    error.status === 429 || (error.code !== undefined && RATE_LIMIT_CODES.has(error.code));

  if (isRateLimited) {
    // Per-address throttle: "For security purposes, you can only request this after 42 seconds."
    const seconds = /after (\d+) seconds?/i.exec(error.message)?.[1];
    if (seconds) {
      return `Un lien vient d’être demandé pour cette adresse. Tu pourras en redemander un dans ${seconds} secondes.`;
    }
    return 'Le nombre de liens envoyés est limité. Réessaie un peu plus tard (jusqu’à une heure).';
  }

  if (error.code === 'email_address_invalid' || error.code === 'validation_failed') {
    return 'Cette adresse email ne semble pas valide. Vérifie-la et réessaie.';
  }

  if (error.code === 'signup_disabled' || error.code === 'otp_disabled') {
    return 'La connexion par lien n’est pas disponible pour cette adresse.';
  }

  // Network failure (offline, server unreachable): supabase-js reports no HTTP status.
  if (!error.status) {
    return 'Impossible de joindre le serveur. Vérifie ta connexion et réessaie.';
  }

  return 'Le lien n’a pas pu être envoyé. Réessaie dans un instant.';
}

/**
 * Reads the error that Supabase appends to the redirect URL when a magic link fails,
 * e.g. `#error=access_denied&error_code=otp_expired&error_description=...`.
 * Returns a French message, or null when the URL carries no error.
 */
export function getLinkErrorMessage(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  if (!params.has('error') && !params.has('error_code')) return null;

  if (params.get('error_code') === 'otp_expired') {
    return 'Ce lien a expiré ou a déjà été utilisé. Demande un nouveau lien.';
  }
  return 'Ce lien n’a pas permis de te connecter. Demande un nouveau lien.';
}
