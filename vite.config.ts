import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';

/** Escribe dist/sw.js con la lista exacta de archivos y una versión que cambia con su contenido. */
const serviceWorker = (): Plugin => ({
  name: 'service-worker', apply: 'build', closeBundle() {
    const files = (readdirSync('dist', { recursive: true, withFileTypes: true })).filter(f => f.isFile() && !f.name.startsWith('.') && !['_headers', 'sw.js', 'index.html', 'wrangler.json'].includes(f.name)).map(f => join(f.parentPath, f.name).replaceAll('\\', '/').replace(/^dist/, '')).sort();
    const h = createHash('sha256').update(readFileSync('dist/index.html')); for (const f of files) h.update(f).update(readFileSync('dist' + f));
    writeFileSync('dist/sw.js', readFileSync('sw.template.js', 'utf8').replace('__VERSION__', h.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(['/', ...files])));
  }
});
export default defineConfig({ plugins: [react(), serviceWorker()], build: { assetsInlineLimit: 0 }, test: { environment: 'happy-dom', include: ['src/**/*.test.{ts,tsx}'] } });
