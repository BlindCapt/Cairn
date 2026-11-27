import { useId, useState, type FormEvent } from 'react';
import { supabase } from '@/shared/lib/supabase';
import { getSignInErrorMessage } from './authErrors';
import styles from './LoginPage.module.css';
import { useAuth } from './useAuth';

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'sent'; email: string }
  | { kind: 'error'; message: string };

export function LoginPage() {
  const { linkError } = useAuth();
  const emailId = useId();
  const messageId = useId();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>(
    linkError ? { kind: 'error', message: linkError } : { kind: 'idle' },
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim();
    if (!address) return;

    setStatus({ kind: 'sending' });
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: window.location.origin },
    });

    setStatus(
      error
        ? { kind: 'error', message: getSignInErrorMessage(error) }
        : { kind: 'sent', email: address },
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>Connexion</h1>

        {status.kind === 'sent' ? (
          <div className={styles.sent}>
            <p role="status">
              Lien envoyé à <strong className={styles.email}>{status.email}</strong>, vérifie ta
              boîte mail.
            </p>
            <p className={styles.hint}>
              Ouvre le lien sur cet appareil pour arriver directement sur Aujourd’hui.
            </p>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setStatus({ kind: 'idle' })}
            >
              Changer d’adresse
            </button>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit}>
            <p className={styles.hint}>
              Pas de mot de passe : tu reçois un lien par email, tu cliques, c’est tout.
            </p>

            <div className={styles.field}>
              <label htmlFor={emailId} className={styles.label}>
                Adresse email
              </label>
              <input
                id={emailId}
                className={styles.input}
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-describedby={status.kind === 'error' ? messageId : undefined}
                disabled={status.kind === 'sending'}
              />
            </div>

            {status.kind === 'error' && (
              <p id={messageId} className={styles.error} role="alert">
                {status.message}
              </p>
            )}

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={status.kind === 'sending'}
            >
              {status.kind === 'sending' ? 'Envoi en cours…' : 'Recevoir un lien de connexion'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
