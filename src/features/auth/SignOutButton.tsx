import { useState } from 'react';
import styles from './SignOutButton.module.css';
import { useAuth } from './useAuth';

export function SignOutButton() {
  const { signOut } = useAuth();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    try {
      await signOut();
    } finally {
      setPending(false);
    }
  }

  return (
    <button type="button" className={styles.button} onClick={handleClick} disabled={pending}>
      Se déconnecter
    </button>
  );
}
