import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { LoginPage, RequireAuth, RequireGuest } from '@/features/auth';
import { CapturePage } from '@/features/capture';
import { ArchivedItemsPage, ItemsPage } from '@/features/items';
import { ProfileEditPage, ProfilesPage } from '@/features/profiles';
import { ComponentsPage, SettingsPage } from '@/features/settings';
import { TodayPage } from '@/features/today';
import { AppLayout } from './AppLayout';
import { AppErrorFallback } from './ErrorBoundary';
import { paths, type RouteHandle } from './routes';

const handle = (value: RouteHandle) => value;

export const routes: RouteObject[] = [
  {
    // Every app screen requires a session.
    element: <RequireAuth redirectTo={paths.login} />,
    errorElement: <AppErrorFallback />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            path: paths.today,
            element: <TodayPage />,
            handle: handle({ title: 'Aujourd’hui', fab: true }),
          },
          { path: paths.capture, element: <CapturePage />, handle: handle({ title: 'Capture' }) },
          {
            path: paths.profiles,
            element: <ProfilesPage />,
            handle: handle({ title: 'Profils', fab: true }),
          },
          {
            path: paths.profile,
            element: <ProfileEditPage />,
            handle: handle({ title: 'Profil', secondary: true }),
          },
          {
            path: paths.items,
            element: <ItemsPage />,
            handle: handle({ title: 'Items', fab: true }),
          },
          {
            path: paths.archivedItems,
            element: <ArchivedItemsPage />,
            handle: handle({ title: 'Items archivés', secondary: true }),
          },
          {
            path: paths.settings,
            element: <SettingsPage />,
            handle: handle({ title: 'Réglages', secondary: true }),
          },
          {
            path: paths.components,
            element: <ComponentsPage />,
            handle: handle({ title: 'Composants', secondary: true }),
          },
        ],
      },
    ],
  },
  {
    element: <RequireGuest redirectTo={paths.today} />,
    errorElement: <AppErrorFallback />,
    children: [{ path: paths.login, element: <LoginPage /> }],
  },
  // Unknown paths, including the Week screen hidden until v0.2.
  { path: '*', element: <Navigate to={paths.today} replace /> },
];

export const router = createBrowserRouter(routes);
