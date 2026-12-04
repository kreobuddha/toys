/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Fingerprint of the translation files, set at build time (vite.config.ts). */
declare const __LOCALES_HASH__: string;
