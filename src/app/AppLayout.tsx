import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useMatches, useNavigate } from 'react-router';
import { useAuth } from '@/features/auth';
import { QuickCaptureSheet, useInboxCount, useReturnOverdueCaptures } from '@/features/capture';
import { useToday } from '@/shared/hooks';
import {
  BackIcon,
  CaptureIcon,
  Fab,
  IconButton,
  ItemsIcon,
  ProfilesIcon,
  SettingsIcon,
  TodayIcon,
} from '@/shared/ui';
import { OfflineBanner } from './OfflineBanner';
import { UpdatePrompt } from './UpdatePrompt';
import { isRouteHandle, paths } from './routes';
import styles from './AppLayout.module.css';

/** Main navigation, in display order. The Week tab comes back in v0.2. */
const navEntries = [
  { to: paths.today, label: 'Aujourd’hui', Icon: TodayIcon },
  { to: paths.capture, label: 'Capture', Icon: CaptureIcon },
  { to: paths.profiles, label: 'Profils', Icon: ProfilesIcon },
  { to: paths.items, label: 'Items', Icon: ItemsIcon },
] as const;

function useRouteHandle() {
  const matches = useMatches();
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const handle = matches[index]?.handle;
    if (isRouteHandle(handle)) return handle;
  }
  return null;
}

export function AppLayout() {
  const { user } = useAuth();
  const today = useToday();
  useReturnOverdueCaptures(user?.id, today);

  const inboxCount = useInboxCount(today);
  const [quickCapture, setQuickCapture] = useState(false);
  const handle = useRouteHandle();
  const title = handle?.title ?? 'Cairn';
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = handle ? `${handle.title} · Cairn` : 'Cairn';
    return () => {
      document.title = 'Cairn';
    };
  }, [handle]);

  function goBack() {
    // Opened directly (no previous page in the app): go to Today rather than leave the app.
    if (location.key === 'default') navigate(paths.today);
    else navigate(-1);
  }

  return (
    <div className={styles.shell}>
      <div className={styles.content}>
        <header className={styles.header}>
          {handle?.secondary && <IconButton label="Retour" icon={<BackIcon />} onClick={goBack} />}
          <h1 className={styles.title}>{title}</h1>
          {!handle?.secondary && (
            <Link
              to={paths.settings}
              className={styles.headerLink}
              aria-label="Réglages"
              title="Réglages"
            >
              <SettingsIcon />
            </Link>
          )}
        </header>
        <OfflineBanner />
        <UpdatePrompt />
        <main className={styles.main}>
          <Outlet />
        </main>
      </div>
      <nav className={styles.nav} aria-label="Navigation principale">
        <ul className={styles.navList} role="list">
          {navEntries.map(({ to, label, Icon }) => (
            <li key={to} className={styles.navItem}>
              <NavLink
                to={to}
                end
                className={({ isActive }) =>
                  isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
                }
              >
                <Icon />
                <span>
                  {label}
                  {to === paths.capture && inboxCount > 0 && (
                    <>
                      <span aria-hidden="true"> · {inboxCount}</span>
                      <span className="sr-only">, {inboxCount} à trier</span>
                    </>
                  )}
                </span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {handle?.fab && <Fab label="Capture rapide" onClick={() => setQuickCapture(true)} />}
      <QuickCaptureSheet open={quickCapture} onClose={() => setQuickCapture(false)} />
    </div>
  );
}
