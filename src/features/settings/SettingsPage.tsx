import { Link } from 'react-router';
import { SignOutButton, useAuth } from '@/features/auth';
import { Card } from '@/shared/ui';
import { formatAppVersion } from './appVersion';
import styles from './SettingsPage.module.css';

export function SettingsPage() {
  const { user } = useAuth();

  return (
    <>
      <Card as="section" aria-labelledby="settings-account" className={styles.section}>
        <h2 id="settings-account" className={styles.heading}>
          Compte
        </h2>
        <p className={styles.label}>Connecté avec</p>
        <p className={styles.value}>{user?.email ?? 'Adresse inconnue'}</p>
        <SignOutButton />
      </Card>
      <Card as="section" aria-labelledby="settings-about" className={styles.section}>
        <h2 id="settings-about" className={styles.heading}>
          À propos
        </h2>
        <p className={styles.label}>Version de l’app</p>
        <p className={styles.value}>{formatAppVersion(__APP_VERSION__, __APP_BUILD__)}</p>
        <Link to="components" className={styles.link}>
          Vérifier l’affichage des composants
        </Link>
      </Card>
    </>
  );
}
