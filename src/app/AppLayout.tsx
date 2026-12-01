import { NavLink, Outlet } from 'react-router';
import { SignOutButton, useAuth } from '@/features/auth';
import { useReturnOverdueCaptures } from '@/features/capture';
import { useToday } from '@/shared/hooks';
import { navEntries } from './routes';
import styles from './AppLayout.module.css';

export function AppLayout() {
  const { user } = useAuth();
  const today = useToday();
  useReturnOverdueCaptures(user?.id, today);

  return (
    <div className={styles.shell}>
      <main className={styles.main}>
        {/* Temporary: moves to the settings screen later. */}
        <div className={styles.accountBar}>
          <SignOutButton />
        </div>
        <Outlet />
      </main>
      <nav className={styles.nav} aria-label="Navigation principale">
        <ul className={styles.navList} role="list">
          {navEntries.map((entry) => (
            <li key={entry.to}>
              <NavLink
                to={entry.to}
                end
                className={({ isActive }) =>
                  isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
                }
              >
                {entry.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
