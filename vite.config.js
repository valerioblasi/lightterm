import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// informazioni di build mostrate in Impostazioni → Info
function git(cmd) {
  try { return execSync(`git ${cmd}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; }
}
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));
const BUILD = {
  version: pkg.version,
  commit: (process.env.GITHUB_SHA || git('rev-parse HEAD')).slice(0, 7),
  date: new Date().toISOString(),
  run: process.env.GITHUB_RUN_NUMBER || '',
};

export default defineConfig({
  clearScreen: false,
  define: { __BUILD__: JSON.stringify(BUILD) },
  server: { port: 1420, strictPort: true },
  build: { target: 'es2022', outDir: 'dist', chunkSizeWarningLimit: 2000 },
  esbuild: { target: 'es2022' },
});
