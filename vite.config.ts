import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const LOCALES_DIR = fileURLToPath(new URL('./public/locales', import.meta.url));

/**
 * A fingerprint of every translation file. The app asks for the files with it in the query, so a
 * release that changes the copy gets past any copy a browser has kept; one that does not keeps it.
 */
const localesHash = (): string => {
  const hash = createHash('sha256');
  const files = readdirSync(LOCALES_DIR, { recursive: true, encoding: 'utf8' }).sort();
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    hash.update(file).update(readFileSync(join(LOCALES_DIR, file)));
  }
  return hash.digest('hex').slice(0, 10);
};

export default defineConfig(({ command }) => ({
  plugins: [react()],
  define: {
    // The dev server edits the files under the running app, so it takes a fresh value each start.
    __LOCALES_HASH__: JSON.stringify(command === 'serve' ? String(Date.now()) : localesHash()),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@components': fileURLToPath(new URL('./src/components', import.meta.url)),
      '@sections': fileURLToPath(new URL('./src/sections', import.meta.url)),
    },
  },
  server: { port: 5173 },
}));
