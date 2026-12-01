/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** App version from package.json, injected at build time (vite.config.ts). */
declare const __APP_VERSION__: string;
/** Short commit hash of the deployed build (Vercel), empty in local builds. */
declare const __APP_BUILD__: string;
