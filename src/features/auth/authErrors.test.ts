import { getLinkErrorMessage, getSignInErrorMessage } from './authErrors';

describe('getSignInErrorMessage', () => {
  it('gives the remaining delay for the per-address throttle', () => {
    expect(
      getSignInErrorMessage({
        code: 'over_email_send_rate_limit',
        status: 429,
        message: 'For security purposes, you can only request this after 42 seconds.',
      }),
    ).toContain('dans 42 secondes');
  });

  it('explains the global email rate limit', () => {
    expect(
      getSignInErrorMessage({ code: undefined, status: 429, message: 'email rate limit exceeded' }),
    ).toMatch(/limité/);
  });

  it('flags an invalid address', () => {
    expect(
      getSignInErrorMessage({ code: 'email_address_invalid', status: 400, message: '' }),
    ).toMatch(/pas valide/);
  });

  it('detects network failures', () => {
    expect(
      getSignInErrorMessage({ code: undefined, status: 0, message: 'Failed to fetch' }),
    ).toMatch(/connexion/);
  });

  it('falls back to a generic message', () => {
    expect(getSignInErrorMessage({ code: 'unexpected', status: 500, message: '' })).toMatch(
      /n’a pas pu être envoyé/,
    );
  });
});

describe('getLinkErrorMessage', () => {
  it('returns null without an error in the URL', () => {
    expect(getLinkErrorMessage('')).toBeNull();
    expect(getLinkErrorMessage('#access_token=abc&type=magiclink')).toBeNull();
  });

  it('explains an expired or already used link', () => {
    expect(
      getLinkErrorMessage(
        '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid',
      ),
    ).toMatch(/expiré/);
  });

  it('handles any other link error', () => {
    expect(getLinkErrorMessage('#error=server_error')).toMatch(/nouveau lien/);
  });
});
