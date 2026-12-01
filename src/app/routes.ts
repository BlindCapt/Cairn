/** Route paths, shared by the router and the navigation bar. */
export const paths = {
  today: '/',
  capture: '/capture',
  profiles: '/profiles',
  profile: '/profiles/:profileId',
  items: '/items',
  archivedItems: '/items/archived',
  settings: '/settings',
  /** Checks the shared components on a device (reached from Settings). */
  components: '/settings/components',
  login: '/login',
} as const;

/** Data attached to each app route (`handle`), read by the layout header. */
export interface RouteHandle {
  /** Screen title (French), shown in the header and the browser tab. */
  title: string;
  /** Secondary screen: the header shows "Retour" instead of the settings link. */
  secondary?: boolean;
  /** Shows the floating quick capture button. */
  fab?: boolean;
}

export function isRouteHandle(value: unknown): value is RouteHandle {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { title?: unknown }).title === 'string'
  );
}
